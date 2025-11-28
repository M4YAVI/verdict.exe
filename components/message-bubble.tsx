"use client"

import { cn } from "@/lib/utils"
import { Scale, User, FileText, ImageIcon } from "lucide-react"
import type { Message } from "./judge-app"

interface MessageBubbleProps {
  message: Message
  party: "plaintiff" | "defendant"
}

export function MessageBubble({ message, party }: MessageBubbleProps) {
  const isJudge = message.role === "judge"
  const isOwnMessage = message.role === party

  return (
    <div className={cn("flex gap-2", isOwnMessage ? "flex-row-reverse" : "flex-row")}>
      <div
        className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
          isJudge
            ? "bg-judge/10 border border-judge"
            : isOwnMessage
              ? party === "plaintiff"
                ? "bg-plaintiff/10 border border-plaintiff"
                : "bg-defendant/10 border border-defendant"
              : "bg-muted border border-border",
        )}
      >
        {isJudge ? (
          <Scale className="w-4 h-4 text-judge" />
        ) : (
          <User
            className={cn(
              "w-4 h-4",
              isOwnMessage ? (party === "plaintiff" ? "text-plaintiff" : "text-defendant") : "text-muted-foreground",
            )}
          />
        )}
      </div>

      <div
        className={cn(
          "max-w-[80%] rounded-xl px-4 py-2",
          isJudge
            ? "bg-judge/10 border border-judge/30"
            : isOwnMessage
              ? party === "plaintiff"
                ? "bg-plaintiff/10 border border-plaintiff/30"
                : "bg-defendant/10 border border-defendant/30"
              : "bg-muted border border-border",
        )}
      >
        <div className="flex items-center gap-2 mb-1">
          <span
            className={cn(
              "text-xs font-medium",
              isJudge
                ? "text-judge"
                : isOwnMessage
                  ? party === "plaintiff"
                    ? "text-plaintiff"
                    : "text-defendant"
                  : "text-muted-foreground",
            )}
          >
            {isJudge ? "AI Judge" : message.role.charAt(0).toUpperCase() + message.role.slice(1)}
          </span>
          <span className="text-xs text-muted-foreground">{message.timestamp.toLocaleTimeString()}</span>
        </div>

        <p className="text-sm text-foreground whitespace-pre-wrap">{message.content}</p>

        {message.attachments && message.attachments.length > 0 && (
          <div className="mt-2 space-y-2">
            {message.attachments.map((att) => (
              <div key={att.id} className="flex items-center gap-2 bg-background/50 rounded-lg p-2 text-xs">
                {att.type === "image" ? (
                  <>
                    <ImageIcon className="w-4 h-4 text-muted-foreground" />
                    <img
                      src={att.url || "/placeholder.svg"}
                      alt={att.name}
                      className="max-w-32 max-h-32 rounded object-cover"
                    />
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4 text-muted-foreground" />
                    <span className="text-muted-foreground">{att.name}</span>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
