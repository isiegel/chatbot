import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ChatInput } from '../../src/components/ChatInput';

describe('ChatInput', () => {
  it('sends trimmed messages on submit and clears the input', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();

    render(<ChatInput onSend={onSend} onStop={vi.fn()} isLoading={false} />);

    const input = screen.getByLabelText('Message input');
    await user.type(input, '  Hello Claude  ');
    await user.click(screen.getByRole('button', { name: 'Send message' }));

    expect(onSend).toHaveBeenCalledWith('Hello Claude');
    expect(input).toHaveValue('');
  });

  it('shows a stop button while loading', async () => {
    const user = userEvent.setup();
    const onStop = vi.fn();

    render(<ChatInput onSend={vi.fn()} onStop={onStop} isLoading />);

    await user.click(screen.getByRole('button', { name: 'Stop generating' }));

    expect(onStop).toHaveBeenCalledTimes(1);
  });
});
