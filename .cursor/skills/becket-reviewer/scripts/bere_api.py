#!/usr/bin/env python3
# Standard library only: the API driver (MAV-303) runs this in the process that holds the API key, as
# `python3 -I -S`, and an SDK would bring unpinned packages into it. MAV-296 has the security review.
import argparse
import http.client
import json
import re
import ssl
import sys
import time

HOST = "api.anthropic.com"
API_VERSION = "2026-10-21"
# The system bundle where Bere runs (Ubuntu runners, then macOS), never a path the environment names:
# SSL_CERT_FILE and REQUESTS_CA_BUNDLE could point the client at a CA that signs anything.
CA_FILES = ("/etc/ssl/certs/ca-certificates.crt", "/etc/ssl/cert.pem")
TIMEOUT_S = 600
ATTEMPTS = 4
BACKOFF_CAP_S = 60
MODELS = {"haiku": "claude-haiku-5-5", "sonnet": "claude-sonnet-5-5", "opus": "claude-opus-5-5"}
# Bere's (model, effort) settings as request fields. Every 5.5 model thinks adaptively when `thinking` is left out;
# Opus 5.5 can't turn it off and defaults to medium effort, so effort is always explicit. Haiku 5.5 accepts
# disabled thinking at high effort or below, which is what "minimal" asks for.
SETTINGS = {
    ("haiku", "minimal"): {"thinking": {"type": "disabled"}, "output_config": {"effort": "low"}},
    ("haiku", "low"): {"output_config": {"effort": "low"}},
    ("sonnet", "low"): {"output_config": {"effort": "low"}},
    ("sonnet", "medium"): {"output_config": {"effort": "medium"}},
    ("sonnet", "high"): {"output_config": {"effort": "high"}},
    ("opus", "medium"): {"output_config": {"effort": "medium"}},
    ("opus", "high"): {"output_config": {"effort": "high"}},
}
# The only key the loopback path takes, so a test can never send a real key to a host it chose.
RE_DUMMY_KEY = re.compile(r"bere-dummy-[\w-]+")
RE_KEY = re.compile(r"sk-ant-[\w-]+")


class ApiError(Exception):
    def __init__(self, *, status, request_id, reason):
        super().__init__(status, request_id, reason)
        self.status, self.request_id, self.reason = status, request_id, reason

    def __str__(self):
        # Status and request id only: headers and bodies can carry the key back.
        return "The API request failed: {} (status {}, request id {}).".format(
            self.reason, self.status if self.status is not None else "none", self.request_id or "none"
        )


def redact(text, key):
    return RE_KEY.sub("[redacted]", text.replace(key, "[redacted]") if key else text)


# style-check keep: two callers, post and the test that shows the environment's CA settings don't reach it
def tls_context():
    for ca in CA_FILES:
        try:
            # With cafile set, the context loads only that file: no default paths, so no SSL_CERT_FILE.
            return ssl.create_default_context(cafile=ca)
        except (FileNotFoundError, ssl.SSLError):
            continue
    raise ApiError(status=None, request_id=None, reason="no system CA bundle at " + " or ".join(CA_FILES))


def post(body, *, key, loopback_port=None):
    if loopback_port is not None and not RE_DUMMY_KEY.fullmatch(key):
        raise ApiError(status=None, request_id=None, reason="the loopback port takes only a bere-dummy- test key")
    payload = json.dumps(body).encode()
    for attempt in range(ATTEMPTS):
        # http.client, not urllib: it reads no proxy settings from the environment and follows no redirect.
        conn = (
            http.client.HTTPSConnection(HOST, 443, timeout=TIMEOUT_S, context=tls_context())
            if loopback_port is None
            else http.client.HTTPConnection("127.0.0.1", loopback_port, timeout=TIMEOUT_S)
        )
        try:
            conn.request(
                "POST",
                "/v1/messages",
                body=payload,
                headers={"content-type": "application/json", "anthropic-version": API_VERSION, "x-api-key": key},
            )
            resp = conn.getresponse()
            data = resp.read()
        except (OSError, http.client.HTTPException) as error:
            raise ApiError(status=None, request_id=None, reason=f"no response ({type(error).__name__})") from None
        finally:
            conn.close()
        # The server names the request id, so only its documented shape is repeated.
        request_id = m.group(0) if (m := re.fullmatch(r"req_\w{1,64}", resp.getheader("request-id") or "")) else None
        if 300 <= resp.status < 400:
            raise ApiError(status=resp.status, request_id=request_id, reason="redirect refused")
        if resp.status == 429 or resp.status >= 500:
            if attempt + 1 == ATTEMPTS:
                raise ApiError(
                    status=resp.status, request_id=request_id, reason=f"still failing after {ATTEMPTS} tries"
                )
            try:
                wait = float(resp.getheader("retry-after") or "")
            except ValueError:
                wait = 2.0 * 2**attempt
            time.sleep(min(max(wait, 0.0), BACKOFF_CAP_S))
            continue
        if resp.status != 200:
            raise ApiError(status=resp.status, request_id=request_id, reason="rejected, not retried")
        try:
            message = json.loads(data)
            u = message["usage"]
            # MAV-294's token classes, so both review paths write one usage.json schema.
            usage = {
                "input": u["input_tokens"],
                "write_5m": (u.get("cache_creation") or {}).get(
                    "ephemeral_5m_input_tokens", u.get("cache_creation_input_tokens") or 0
                ),
                "write_1h": (u.get("cache_creation") or {}).get("ephemeral_1h_input_tokens") or 0,
                "cache_read": u.get("cache_read_input_tokens") or 0,
                "output": u["output_tokens"],
            }
        except (ValueError, TypeError, KeyError):
            raise ApiError(
                status=resp.status, request_id=request_id, reason="no message with usage in the response"
            ) from None
        if not all(type(n) is int and n >= 0 for n in usage.values()):
            raise ApiError(status=resp.status, request_id=request_id, reason="usage that isn't token counts")
        return {"message": message, "usage": usage, "request_id": request_id, "attempts": attempt + 1}
    raise AssertionError("unreachable: the last attempt returns or raises")


def main():
    ap = argparse.ArgumentParser(
        prog="bere_api.py",
        description="Send one Messages API request for a Bere task and print the reply and its usage as JSON. "
        "The API key is read from the first line of stdin. Not wired into Bere yet (MAV-303).",
    )
    ap.add_argument(
        "--request",
        required=True,
        help='a JSON file: {"model": "haiku|sonnet|opus", "effort": "...", "system": "...", "user": "...", '
        '"max_tokens": N}',
    )
    ap.add_argument(
        "--loopback-port",
        type=int,
        help="tests only: send to this port on 127.0.0.1, with a bere-dummy- key; any other key is refused",
    )
    args = ap.parse_args()
    key = sys.stdin.readline().strip()
    try:
        with open(args.request, encoding="utf-8") as file:
            task = json.load(file)
        out = post(
            {
                "model": MODELS[task["model"]],
                "max_tokens": task["max_tokens"],
                "system": task["system"],
                "messages": [{"role": "user", "content": task["user"]}],
                **SETTINGS[(task["model"], task["effort"])],
            },
            key=key,
            loopback_port=args.loopback_port,
        )
    except ApiError as error:
        sys.exit(redact(str(error), key))
    except Exception as error:
        # Only the kind of failure: a message or a traceback could quote the key or the request.
        sys.exit(f"The request failed: {type(error).__name__}.")
    print(redact(json.dumps(out, indent=1), key))


if __name__ == "__main__":
    main()
