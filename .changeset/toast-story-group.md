---
"@becket-ui/mcp": patch
---

Components: Toast. `list_components` and `get_component_props` put `ToastProvider` in the Feedback
group. The catalog read its group from a toast message in the stories, "Saved", instead of the
story's own title.
