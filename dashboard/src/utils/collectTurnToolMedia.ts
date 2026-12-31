import type { ChatMessage } from "../pages/Chat/hooks/useChat";
import { dockFileTabId } from "../pages/Chat/utils/dockFilePath";
import type { AssistantTurnSplit } from "../pages/Chat/utils/messageContent";
import {
  collectToolMediaFromToolData,
  toolDeliversMedia,
  workspacePathFromAccessUrl,
  type ToolMediaItem,
} from "./toolMediaBlocks";

export type TurnToolMedia = {
  images: ToolMediaItem[];
  videos: ToolMediaItem[];
  files: Array<{ url: string; filename?: string }>;
};

export function collectTurnToolMedia(
  split: AssistantTurnSplit,
  agentId?: string | null,
): TurnToolMedia {
  const images: ToolMediaItem[] = [];
  const seenImages = new Set<string>();
  const videos: ToolMediaItem[] = [];
  const files: Array<{ url: string; filename?: string }> = [];

  for (const msg of split?.tools ?? []) {
    const owner = msg.speakerAgentId?.trim() || agentId;
    const delivers = toolDeliversMedia(msg.toolData);
    if (!delivers && (!msg.attachments || msg.attachments.length === 0)) {
      continue;
    }
    const batch = collectToolMediaFromToolData(
      delivers ? msg.toolData : undefined,
      owner,
      msg.attachments,
    );
    for (const image of batch.images) {
      // Generation and delivery can reference the same file by relative and absolute paths.
      const agent = image.url.match(
        /^\/api\/agents\/([^/]+)\/(?:media\/preview|workspace\/download)\?/,
      )?.[1];
      const path = agent && workspacePathFromAccessUrl(image.url);
      const key = path ? dockFileTabId(path, agent) : image.url;
      if (seenImages.has(key)) continue;
      seenImages.add(key);
      images.push(image);
    }
    videos.push(...batch.videos);
    files.push(...batch.files);
  }

  return { images, videos, files };
}

export function collectMessageToolMedia(
  message: ChatMessage,
  agentId?: string | null,
): TurnToolMedia {
  return collectToolMediaFromToolData(
    message.toolData,
    agentId,
    message.attachments,
  );
}
