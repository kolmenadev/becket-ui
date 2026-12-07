---
"@becket-ui/react": minor
---

Components: Button, Card, Checkbox, Code, Dialog, Drawer, Field, Flex, Heading, Kbd, Link, Mark, Menu, Select, Separator, SimpleGrid, SkipLink, Spinner, Stack, Table, Tabs, Text, Textarea, TextField, VisuallyHidden. Types: every component now exports its `*Props` type from `@becket-ui/react` (`ButtonProps`, `DialogProps`, `DialogTitleProps`, `DrawerTitleProps` and the rest), so a wrapper can type its props.

Breaking: React peers are now `^19.0.0` (were `>=19`); a project on React 20 or later stays on the previous Becket UI release until a release declares support for it. Every export carries a release tag, and `normalizeResponsiveValue`, `normalizeGapValue` and `resolveBreakpointAlias` are marked `@internal` and `@deprecated`: they stay in the barrel until MAV-288 and are not for app code.
