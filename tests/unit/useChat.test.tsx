import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useChat } from '../../src/hooks/useChat';

function textResponse(chunks: string[]) {
  return new Response(
    new ReadableStream({
      start(controller) {
        const encoder = new TextEncoder();
        for (const chunk of chunks) {
          controller.enqueue(encoder.encode(chunk));
        }
        controller.close();
      },
    }),
  );
}

describe('useChat', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('streams assistant text into the placeholder message', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(textResponse(['Hel', 'lo']));

    const { result } = renderHook(() => useChat());

    await act(async () => {
      await result.current.sendMessage('Hello?');
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/chat',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'Hello?' }],
        }),
      }),
    );

    await waitFor(() => {
      expect(result.current.messages).toHaveLength(2);
    });
    expect(result.current.messages[0]).toMatchObject({
      role: 'user',
      content: 'Hello?',
    });
    expect(result.current.messages[1]).toMatchObject({
      role: 'assistant',
      content: 'Hello',
    });
    expect(result.current.error).toBeNull();
    expect(result.current.isLoading).toBe(false);
  });

  it('surfaces 404 API errors and removes the assistant placeholder', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('', { status: 404 }),
    );

    const { result } = renderHook(() => useChat());

    await act(async () => {
      await result.current.sendMessage('Are you there?');
    });

    expect(result.current.messages).toEqual([
      expect.objectContaining({
        role: 'user',
        content: 'Are you there?',
      }),
    ]);
    expect(result.current.error).toContain('Chat API was not found at /api/chat');
    expect(result.current.isLoading).toBe(false);
  });
});
