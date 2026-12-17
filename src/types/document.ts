import type { JSONContent as Node } from '@tiptap/core'
export type { Node }
export interface WritingAssistant {
  suggest(source: Readonly<Node>, signal: AbortSignal): Promise<Node>
}
