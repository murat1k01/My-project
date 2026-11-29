// Помощник ALT AI на сервере: запрос к Claude через официальный SDK.
// Ключ берётся только из окружения сервера (ANTHROPIC_API_KEY или профиль `ant auth login`)
// и никогда не попадает в приложение на телефоне.
import Anthropic from '@anthropic-ai/sdk';

const MODEL = 'claude-opus-5-5';

/** Есть ли у сервера доступ к Claude. Без него маршрут /api/ai/chat честно отвечает 501. */
export function aiConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || process.env.ANTHROPIC_PROFILE || process.env.ALT_AI_ENABLED === '1');
}

/**
 * Возвращает функцию ({ system, messages }) => Promise<{ text, refused }>.
 * system — правила помощника и сведения об университете (кешируются), messages — последние реплики чата.
 */
export function createAi() {
  const client = new Anthropic();
  return async ({ system, messages }) => {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      // Чат: короткие ответы важнее глубины размышлений
      output_config: { effort: 'low' },
      // Если модель откажется по правилам безопасности, сервер API сам повторит запрос на подходящей модели
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
      messages,
    });
    if (response.stop_reason === 'refusal') return { text: '', refused: true };
    const text = response.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('\n')
      .trim();
    return { text, refused: false };
  };
}
