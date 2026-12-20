<!-- block heading -->

# Becket UI status

<!-- block lead -->

Becket UI {{version}} is a 0.x release, built by one person in the open. This page lists each claim
the site makes: what is shipped, what is counted, what is in progress and what is not measured. Each
claim links to its evidence and shows the day it was last checked.

<!-- block claims -->

## Claims

{{statusTable}}

The same rows are in [/status.json](/status.json).

<!-- block open-findings -->

## Open accessibility findings

Planned. The findings will be published here; they are not published yet.

<!-- block client-javascript -->

## Client JavaScript by component

| JavaScript in the browser                                  | Components                         |
| ---------------------------------------------------------- | ---------------------------------- |
| None                                                       | {{componentsWithoutClientJSNames}} |
| Optional: works in full without it                         | {{componentsOptionalJSNames}}      |
| Enhanced: usable without it, and it adds keyboard behavior | {{componentsEnhancedJSNames}}      |
| Required                                                   | {{componentsRequiredJSNames}}      |
