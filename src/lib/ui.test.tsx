import { it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as api from './api';
import App from '../App';

it('reject/restore and edit notes through interface', async () => {
  render(<App />);
  await userEvent.click(screen.getByText('One-line request'));
  await userEvent.click(screen.getByRole('button', { name: /analyse request/i }));
  await screen.findByText('Review the evidence');
  await userEvent.click(screen.getAllByText('Reject finding')[0]);
  expect(screen.getByText(/Rejected:/)).toBeTruthy();
  await userEvent.click(screen.getByText(/Restore/));
  expect(screen.getAllByText('website').length).toBeGreaterThan(0);
  const editable = screen.getByLabelText('Editable note modern');
  fireEvent.input(editable, { target: { textContent: 'Reviewer clarified visual reference' } });
  await userEvent.click(screen.getAllByText('Save note')[0]);
  await waitFor(() => expect(screen.getByText('Reviewer clarified visual reference').textContent).toContain('Reviewer clarified visual reference'));
});

it('preserves manual brief edits on reject and updates unedited brief on selection add', async () => {
  render(<App />);
  await userEvent.click(screen.getByText('One-line request'));
  await userEvent.click(screen.getByRole('button', { name: /analyse request/i }));
  await screen.findByText('Review the evidence');

  // Selecting source text and adding as confirmed updates the brief automatically when unedited
  const source = document.querySelector('.sourcecontent')!;
  const node = source.firstChild!;
  const range = document.createRange();
  range.setStart(node, 0);
  range.setEnd(node, 5);
  const sel = window.getSelection()!;
  sel.removeAllRanges();
  sel.addRange(range);
  fireEvent.mouseUp(source);
  await userEvent.click(screen.getByRole('button', { name: 'Add as Confirmed' }));
  const briefBox = screen.getByLabelText('Editable project brief') as HTMLTextAreaElement;
  expect(briefBox.value).toContain('“Build”');

  // Once user edits brief manually, rejecting a finding preserves the manual brief text
  fireEvent.change(briefBox, { target: { value: 'Custom edited brief text' } });
  await userEvent.click(screen.getAllByText('Reject finding')[0]);
  expect(briefBox.value).toBe('Custom edited brief text');
});

it('renders a visible error alert when analysis unexpectedly fails', async () => {
  const spy = vi.spyOn(api, 'analyseRequest').mockRejectedValueOnce(new Error('test failure'));
  render(<App />);
  await userEvent.type(screen.getByLabelText('Client request'), 'hi');
  await userEvent.click(screen.getByRole('button', { name: /analyse request/i }));
  await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Analysis failed. Your text is unchanged.'));
  spy.mockRestore();
});

it('shows the manual recovery checklist after an analysis failure and preserves the request', async () => {
  const spy = vi.spyOn(api, 'analyseRequest').mockRejectedValueOnce(new Error('offline'));
  render(<App />);
  const request = screen.getByLabelText('Client request');
  await userEvent.type(request, 'A short request that must remain unchanged.');
  await userEvent.click(screen.getByRole('button', { name: /analyse request/i }));
  await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
  expect((request as HTMLTextAreaElement).value).toBe('A short request that must remain unchanged.');
  expect(screen.getAllByRole('checkbox')).toHaveLength(8);
  expect(screen.getByText(/Use this manual checklist/)).toBeTruthy();
  spy.mockRestore();
});
