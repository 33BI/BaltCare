const mailpitUrl = process.env["MAILPIT_URL"] ?? "http://127.0.0.1:8025";

type MailpitSearchResult = { messages: { ID: string }[] };
type MailpitMessage = { Subject: string; Text: string };

export async function waitForEmail(
  recipient: string,
  matching: (message: MailpitMessage) => boolean = () => true,
  timeoutMilliseconds = 15_000,
): Promise<MailpitMessage> {
  const deadline = Date.now() + timeoutMilliseconds;
  const query = encodeURIComponent(`to:${recipient}`);

  while (Date.now() < deadline) {
    const search = (await (
      await fetch(`${mailpitUrl}/api/v1/search?query=${query}`)
    ).json()) as MailpitSearchResult;
    for (const entry of search.messages) {
      const message = (await (
        await fetch(`${mailpitUrl}/api/v1/message/${entry.ID}`)
      ).json()) as MailpitMessage;
      if (matching(message)) {
        return message;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error(`No email for ${recipient} arrived in time`);
}

export function extractLink(message: MailpitMessage): string {
  const match = /https?:\/\/\S+/.exec(message.Text);
  if (!match) {
    throw new Error("The email contains no link");
  }
  return match[0];
}

export function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}
