import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { FileUpload } from './FileUpload';

const pdf = new File(['%PDF-1.7'], 'report.pdf', { type: 'application/pdf', lastModified: 1 });
const image = new File(['png'], 'photo.png', { type: 'image/png', lastModified: 2 });
const big = new File([new Uint8Array(2048)], 'scan.pdf', {
  type: 'application/pdf',
  lastModified: 3,
});

function picker() {
  return screen.getByLabelText(/Document/, { selector: 'input' });
}

// user-event drops files that don't match `accept` by default; the component's own check is the
// one under test.
const setup = () => userEvent.setup({ applyAccept: false });

describe('FileUpload', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('is a labelled native file input reachable with Tab', async () => {
    const { container } = render(
      <FileUpload label="Document" helperText="PDF only." accept=".pdf" maxSize={1024} />,
    );
    await setup().tab();
    expect(document.activeElement).toBe(picker());
    expect(picker()).toHaveProperty('type', 'file');
    expect(picker().getAttribute('accept')).toBe('.pdf');
    // Both labels name it: the field label and the visible button.
    expect(screen.getByLabelText('Choose file')).toBe(picker());
    expect(screen.getByText(/or drop it here/)).toBeTruthy();
    expect(picker().getAttribute('aria-describedby')).toContain(screen.getByText('PDF only.').id);
    await assertNoAxeViolations(container);
  });

  it('leaves the limits to helperText: no hint of its own, and the helper text described once', () => {
    const { unmount } = render(<FileUpload label="Document" accept=".pdf" maxSize={5_000_000} />);
    expect(picker().hasAttribute('aria-describedby')).toBe(false);
    expect(screen.queryByText(/\.pdf|MB/)).toBeNull();
    unmount();

    render(
      <FileUpload
        label="Document"
        accept=".pdf,application/pdf"
        maxSize={5_000_000}
        helperText="PDF only, up to 5 MB."
      />,
    );
    expect(
      picker()
        .getAttribute('aria-describedby')
        ?.split(' ')
        .map((id) => document.getElementById(id)?.textContent)
        .join(' '),
    ).toBe('PDF only, up to 5 MB.');
  });

  it('lists accepted files with a remove button each', async () => {
    const onFilesChange = vi.fn();
    const { container } = render(
      <FileUpload label="Document" multiple onFilesChange={onFilesChange} />,
    );
    await setup().upload(picker(), [pdf, image]);
    expect(onFilesChange).toHaveBeenLastCalledWith([pdf, image]);
    const list = screen.getByRole('list', { name: 'Selected files' });
    expect(list.textContent).toContain('report.pdf');
    expect(list.textContent).toContain('photo.png');
    expect(screen.getByRole('button', { name: 'Remove photo.png' })).toBeTruthy();
    await assertNoAxeViolations(container);
  });

  it.each([
    [4, '4 B'],
    [1500, '1.5 kB'],
    [5_000_000, '5 MB'],
    [2_500_000_000, '2.5 GB'],
  ])('lists a file of %i bytes as %s by default', (bytes, text) => {
    // Only `size` is read, so a stand-in avoids allocating gigabytes.
    const file = new File([], 'data.bin', { lastModified: 1 });
    Object.defineProperty(file, 'size', { value: bytes });
    render(<FileUpload label="Document" defaultFiles={[file]} />);
    expect(screen.getByRole('listitem').textContent).toContain(text);
  });

  it('adds new picks to the list when multiple, and replaces the file when not', async () => {
    const user = setup();
    const { unmount } = render(<FileUpload label="Document" multiple />);
    await user.upload(picker(), pdf);
    await user.upload(picker(), image);
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    unmount();

    render(<FileUpload label="Document" />);
    await user.upload(picker(), pdf);
    await user.upload(picker(), image);
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      expect.stringContaining('photo.png'),
    ]);
  });

  it('rejects a file that is too large or of the wrong type, and says why below the helper text', async () => {
    const onFilesReject = vi.fn();
    const { container } = render(
      <FileUpload
        label="Document"
        helperText="PDF only."
        multiple
        accept=".pdf,application/pdf"
        maxSize={1024}
        onFilesReject={onFilesReject}
      />,
    );
    await setup().upload(picker(), [pdf, big, image]);
    expect(onFilesReject).toHaveBeenCalledWith([
      { file: big, errors: ['file-too-large'] },
      { file: image, errors: ['file-invalid-type'] },
    ]);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('scan.pdf is larger than');
    expect(alert.textContent).toContain("photo.png isn't an accepted file type.");
    expect(picker().getAttribute('aria-describedby')?.split(' ')).toContain(alert.id);
    // A rejected file doesn't make the field invalid: report.pdf was added.
    expect(picker().hasAttribute('aria-invalid')).toBe(false);
    expect(screen.getByRole('group').hasAttribute('data-invalid')).toBe(false);
    expect(
      screen.getAllByRole('listitem').filter((item) => item.closest('[role="alert"]') === null),
    ).toHaveLength(1);
    // FieldError's glyph marks each message without color (WCAG 1.4.1).
    for (const message of alert.querySelectorAll('li')) {
      expect(message.querySelector('[aria-hidden="true"] svg')).not.toBeNull();
    }
    expect(
      screen.getByText('PDF only.').compareDocumentPosition(alert) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await assertNoAxeViolations(container);
  });

  it('matches MIME wildcards and extensions without case', async () => {
    const onFilesChange = vi.fn();
    render(
      <FileUpload label="Document" multiple accept="image/*,.PDF" onFilesChange={onFilesChange} />,
    );
    await setup().upload(picker(), [pdf, image]);
    expect(onFilesChange).toHaveBeenLastCalledWith([pdf, image]);
  });

  it('rejects files past maxFiles', async () => {
    const onFilesReject = vi.fn();
    render(<FileUpload label="Document" multiple maxFiles={1} onFilesReject={onFilesReject} />);
    await setup().upload(picker(), [pdf, image]);
    expect(onFilesReject).toHaveBeenCalledWith([{ file: image, errors: ['too-many-files'] }]);
    expect(screen.getByRole('alert').textContent).toContain("photo.png wasn't added");
  });

  it('puts the same rejection in the alert again, so it is announced again', () => {
    render(<FileUpload label="Document" accept=".pdf" />);
    // Dropped, not picked: jsdom can't reset the input's files, and picking the same file into an
    // input that still holds it fires no change event.
    const zone = picker().closest('div');
    if (!zone) throw new Error('no drop zone');
    fireEvent.drop(zone, { dataTransfer: { files: [image] } });
    // style-check keep: inlining would change behavior: it has to be read before the second drop.
    const first = screen.getByRole('alert').querySelector('ul');
    fireEvent.drop(zone, { dataTransfer: { files: [image] } });
    const second = screen.getByRole('alert').querySelector('ul');
    expect(second?.textContent).toContain("photo.png isn't an accepted file type.");
    expect(second).not.toBe(first);
  });

  it('removes a file from the keyboard and returns focus to the picker', async () => {
    render(<FileUpload label="Document" multiple defaultFiles={[pdf, image]} />);
    screen.getByRole('button', { name: 'Remove report.pdf' }).focus();
    await setup().keyboard('{Enter}');
    expect(screen.queryByText('report.pdf')).toBeNull();
    expect(document.activeElement).toBe(picker());
  });

  it('keeps a rejected pick out of the native input, so the form never submits it', () => {
    render(<FileUpload label="Document" maxSize={1024} defaultFiles={[pdf]} />);
    const input = picker();
    let files: unknown = [big];
    Object.defineProperty(input, 'files', {
      configurable: true,
      get: () => files,
      set: (next) => {
        files = next;
      },
    });
    // jsdom has neither DataTransfer nor a writable FileList; a plain list stands in for both.
    vi.stubGlobal(
      'DataTransfer',
      class {
        files: File[] = [];
        items = { add: (file: File) => this.files.push(file) };
      },
    );
    fireEvent.change(input);
    expect(screen.getByRole('alert').textContent).toContain('scan.pdf');
    // File objects compare equal by value whatever their contents, so compare names.
    expect((files as File[]).map((file) => file.name)).toEqual(['report.pdf']);
  });

  it('keeps helperText as the hint and shows errorText as the error', async () => {
    const { container } = render(
      <FileUpload label="Document" invalid helperText="PDF only." errorText="Attach the report." />,
    );
    expect(screen.getByText('PDF only.')).toBeTruthy();
    expect(picker().getAttribute('aria-describedby')?.split(' ')).toEqual(
      expect.arrayContaining([
        screen.getByText('PDF only.').id,
        screen.getByText('Attach the report.').closest('[id]')?.id,
      ]),
    );
    await assertNoAxeViolations(container);
  });

  it('accepts dropped files and shows the drag state', () => {
    const onFilesChange = vi.fn();
    render(<FileUpload label="Document" onFilesChange={onFilesChange} />);
    const zone = picker().closest('div');
    if (!zone) throw new Error('no drop zone');
    fireEvent.dragEnter(zone, { dataTransfer: { files: [pdf] } });
    expect(zone.hasAttribute('data-dragging')).toBe(true);
    fireEvent.drop(zone, { dataTransfer: { files: [pdf] } });
    expect(zone.hasAttribute('data-dragging')).toBe(false);
    expect(onFilesChange).toHaveBeenCalledWith([pdf]);
  });

  it('lists a file once when one drop holds the same file twice', () => {
    const onFilesChange = vi.fn();
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<FileUpload label="Document" multiple onFilesChange={onFilesChange} />);
    const zone = picker().closest('div');
    if (!zone) throw new Error('no drop zone');
    fireEvent.drop(zone, {
      dataTransfer: {
        files: [
          pdf,
          new File(['%PDF-1.7'], 'report.pdf', { type: 'application/pdf', lastModified: 1 }),
        ],
      },
    });
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(onFilesChange).toHaveBeenCalledWith([pdf]);
    // Duplicate React keys are reported through console.error.
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it('reports a rejected file once when one drop holds it twice', () => {
    const onFilesReject = vi.fn();
    render(<FileUpload label="Document" multiple accept="image/*" onFilesReject={onFilesReject} />);
    const zone = picker().closest('div');
    if (!zone) throw new Error('no drop zone');
    fireEvent.drop(zone, {
      dataTransfer: {
        files: [
          pdf,
          new File(['%PDF-1.7'], 'report.pdf', { type: 'application/pdf', lastModified: 1 }),
        ],
      },
    });
    expect(onFilesReject).toHaveBeenCalledWith([{ file: pdf, errors: ['file-invalid-type'] }]);
  });

  it('ignores drops and the keyboard when disabled', async () => {
    const onFilesChange = vi.fn();
    render(
      <>
        <FileUpload label="Document" disabled onFilesChange={onFilesChange} />
        <button type="button">After</button>
      </>,
    );
    expect(picker()).toHaveProperty('disabled', true);
    await setup().tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'After' }));
    const zone = picker().closest('div');
    if (!zone) throw new Error('no drop zone');
    // Inactive to assistive tech too, which also exempts its dimmed text from 4.5:1.
    expect(zone.getAttribute('role')).toBe('group');
    expect(zone.getAttribute('aria-disabled')).toBe('true');
    fireEvent.drop(zone, { dataTransfer: { files: [pdf] } });
    expect(onFilesChange).not.toHaveBeenCalled();
  });

  it('can be controlled, and reads helperText as the error when invalid', async () => {
    const onFilesChange = vi.fn();
    const { container } = render(
      <FileUpload
        label="Document"
        files={[pdf]}
        onFilesChange={onFilesChange}
        invalid
        helperText="Attach the signed copy."
      />,
    );
    expect(screen.getByText('report.pdf')).toBeTruthy();
    await setup().click(screen.getByRole('button', { name: 'Remove report.pdf' }));
    expect(onFilesChange).toHaveBeenCalledWith([]);
    // Controlled: the file stays until the parent removes it.
    expect(screen.getByText('report.pdf')).toBeTruthy();
    expect(picker().getAttribute('aria-describedby')).toContain(
      screen.getByText('Attach the signed copy.').id,
    );
    expect(picker().getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByRole('group').hasAttribute('data-invalid')).toBe(true);
    await assertNoAxeViolations(container);
  });

  it('uses the labels it is given in place of the English defaults', async () => {
    render(
      <FileUpload
        label="Document"
        multiple
        accept=".pdf"
        labels={{
          button: 'Elegir archivos',
          drop: 'o suéltalos aquí',
          list: 'Archivos elegidos',
          remove: (file) => `Quitar ${file.name}`,
          error: (code, file) =>
            `${file.name}: ${code === 'file-invalid-type' ? 'tipo no aceptado' : code}`,
          size: (bytes) => `${bytes} octetos`,
        }}
      />,
    );
    await setup().upload(picker(), [pdf, image]);
    expect(screen.getByLabelText('Elegir archivos')).toBe(picker());
    expect(screen.getByText('o suéltalos aquí')).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Archivos elegidos' }).textContent).toContain(
      '8 octetos',
    );
    expect(screen.getByRole('button', { name: 'Quitar report.pdf' })).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toBe('photo.png: tipo no aceptado');
    expect(screen.queryByText(/Choose files|drop them here/)).toBeNull();
  });
});
