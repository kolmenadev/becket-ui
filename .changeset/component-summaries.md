---
"@becket-ui/react": patch
"@becket-ui/mcp": patch
---

Components: Badge, Box, Button, Card, Center, Checkbox, Container, Dialog, Drawer, Field, Flex,
Glyphs, Heading, Icon, Link, List, Menu, Radio, Select, Separator, Spinner, Stack, Tabs, Table, Tag,
Text, Textarea, TextField, ToastProvider, Tooltip, Switch. Each one's JSDoc now opens with one
sentence on what it's for and which neighbour to use instead, shown in editors and by
`list_components`. Nine longer summaries (Avatar, Blockquote, Breadcrumb, Combobox, FileUpload,
Pagination, SimpleGrid, SkipLink, Steps) put their first sentence on its own line, so
`list_components` no longer cuts it mid-sentence. The MCP catalog drops tag-only lines such as
`@public` from summaries (MAV-368).
