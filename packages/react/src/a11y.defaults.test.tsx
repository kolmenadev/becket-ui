import { describe, it } from 'vitest';
import { render } from '@testing-library/react';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Alert } from './components/Alert';
import { Button } from './components/Button';
import { Checkbox } from './components/Checkbox';
import { Combobox } from './components/Combobox';
import { Dialog } from './components/Dialog';
import { Drawer } from './components/Drawer';
import { FileUpload } from './components/FileUpload';
import { Field, FieldInput, FieldHelper, FieldLabel } from './components/Field';
import { Icon } from './components/Icon';
import { Menu, MenuItem } from './components/Menu';
import { Radio, RadioGroup } from './components/Radio';
import { Select } from './components/Select';
import { Spinner } from './components/Spinner';
import { Switch } from './components/Switch';
import { Tab, TabList, TabPanel, Tabs } from './components/Tabs';
import { Textarea } from './components/Textarea';
import { ToastProvider } from './components/Toast';
import { TextField } from './components/TextField';
import { Tooltip } from './components/Tooltip';

describe('Default primitive axe gate', () => {
  it('Button', async () => {
    const { container } = render(<Button>Save</Button>);
    await assertNoAxeViolations(container);
  });

  it('TextField', async () => {
    const { container } = render(<TextField label="Offset" helperText="Optional helper text" />);
    await assertNoAxeViolations(container);
  });

  it('TextField invalid with helper and error', async () => {
    await assertNoAxeViolations(
      render(
        <TextField
          label="Email"
          invalid
          helperText="Use your work address"
          errorText="Enter a valid email address"
        />,
      ).container,
    );
  });

  it('Select', async () => {
    await assertNoAxeViolations(
      render(
        <Select label="Offset" helperText="Optional helper text">
          <option value="one">One</option>
        </Select>,
      ).container,
    );
  });

  it('Textarea', async () => {
    await assertNoAxeViolations(
      render(<Textarea label="Offset" helperText="Optional helper text" />).container,
    );
  });

  it('Field', async () => {
    const { container } = render(
      <Field>
        <FieldLabel>Offset</FieldLabel>
        <FieldInput placeholder="3" />
        <FieldHelper>Optional helper text</FieldHelper>
      </Field>,
    );
    await assertNoAxeViolations(container);
  });

  it('Checkbox', async () => {
    const { container } = render(
      <Checkbox label="Accept terms" description="You can unsubscribe anytime." />,
    );
    await assertNoAxeViolations(container);
  });

  it('Radio', async () => {
    const { container } = render(
      <RadioGroup legend="Plan" name="plan">
        <Radio value="free" label="Free" />
        <Radio value="pro" label="Pro" />
      </RadioGroup>,
    );
    await assertNoAxeViolations(container);
  });

  it('Switch', async () => {
    const { container } = render(<Switch label="Notifications" />);
    await assertNoAxeViolations(container);
  });

  it('Spinner', async () => {
    const { container } = render(<Spinner />);
    await assertNoAxeViolations(container);
  });

  it('Tooltip wrapping Button', async () => {
    render(
      <Tooltip content="Short glossary hint.">
        <Button>Hover me</Button>
      </Tooltip>,
    );
    // The always-rendered hidden tip is portaled out of the render container.
    await assertNoAxeViolations(document.body);
  });

  it('Tooltip wrapping Icon', async () => {
    await assertNoAxeViolations(
      render(
        <Tooltip content="Info">
          <Icon aria-label="Info">
            <svg />
          </Icon>
        </Tooltip>,
      ).container,
    );
  });

  it('Dialog', async () => {
    const { container } = render(
      <Dialog open title="Confirm" footer={<Button>Cancel</Button>}>
        Native dialog body.
      </Dialog>,
    );
    await assertNoAxeViolations(container);
  });

  it('Drawer', async () => {
    const { container } = render(
      <Drawer open title="Filters" footer={<Button>Done</Button>}>
        Same a11y as Dialog.
      </Drawer>,
    );
    await assertNoAxeViolations(container);
  });

  it('Menu', async () => {
    const { container } = render(
      <Menu label="Actions">
        <MenuItem>Edit</MenuItem>
        <MenuItem>Duplicate</MenuItem>
      </Menu>,
    );
    await assertNoAxeViolations(container);
  });

  it('Tabs', async () => {
    const { container } = render(
      <Tabs defaultValue="one">
        <TabList>
          <Tab value="one">Overview</Tab>
          <Tab value="two">Activity</Tab>
        </TabList>
        <TabPanel value="one">First panel.</TabPanel>
        <TabPanel value="two">Second panel.</TabPanel>
      </Tabs>,
    );
    await assertNoAxeViolations(container);
  });

  it('FileUpload', async () => {
    await assertNoAxeViolations(
      render(<FileUpload label="Document" helperText="Optional helper text" />).container,
    );
  });

  it('Alert', async () => {
    await assertNoAxeViolations(
      render(
        <Alert title="Saved" onDismiss={() => {}}>
          Your changes are live.
        </Alert>,
      ).container,
    );
  });

  it('ToastProvider', async () => {
    await assertNoAxeViolations(render(<ToastProvider>App</ToastProvider>).container);
  });

  it('Combobox', async () => {
    await assertNoAxeViolations(
      render(
        <Combobox
          label="Country"
          helperText="Optional helper text"
          options={[{ value: 'is', label: 'Iceland' }]}
        />,
      ).container,
    );
  });
});
