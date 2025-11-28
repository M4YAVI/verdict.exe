"use client"

import type React from "react"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Menu, Send, Paperclip, X, FileText, ImageIcon, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Message, CaseState, CasePhase, Party, Attachment } from "./judge-app"
import { MessageBubble } from "./message-bubble"

interface DefendantPanelProps {
  isOpen: boolean
  onToggle: () => void
  messages: Message[]
  onSendMessage: (message: Omit<Message, "id" | "timestamp">) => Message
  apiKey: string
  caseState: CaseState
  isLoading: boolean
  setIsLoading: (loading: boolean) => void
  updatePhase: (phase: CasePhase) => void
  updateSpeaker: (speaker: Party) => void
}

export function DefendantPanel({
  isOpen,
  onToggle,
  messages,
  onSendMessage,
  caseState,
  isLoading,
}: DefendantPanelProps) {
  const [input, setInput] = useState("")
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const canRespond = caseState.currentSpeaker === "defendant" && !isLoading

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setIsUploading(true)

    for (const file of Array.from(files)) {
      const reader = new FileReader()
      reader.onload = () => {
        const base64 = reader.result as string
        const isImage = file.type.startsWith("image/")

        setAttachments((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            type: isImage ? "image" : "document",
            name: file.name,
            url: base64,
          },
        ])
      }
      reader.readAsDataURL(file)
    }

    setIsUploading(false)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if ((!input.trim() && attachments.length === 0) || !canRespond) return

    onSendMessage({
      role: "defendant",
      content: input.trim(),
      attachments: attachments.length > 0 ? attachments : undefined,
    })

    setInput("")
    setAttachments([])
  }

  return (
    <div
      className={cn(
        "h-full bg-card border-l border-border flex flex-col transition-all duration-300",
        isOpen ? "w-80 lg:w-96" : "w-12",
      )}
    >
      <div className="flex items-center justify-between p-3 border-b border-border bg-defendant/5">
        {isOpen && (
          <h2 className="font-semibold text-defendant flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-defendant animate-pulse" />
            Defendant
          </h2>
        )}
        <button
          onClick={onToggle}
          className="p-1.5 hover:bg-defendant/10 rounded-lg transition-colors ml-auto"
          aria-label="Toggle defendant panel"
        >
          <Menu className="w-5 h-5 text-defendant" />
        </button>
      </div>

      {isOpen && (
        <>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p className="text-sm">Waiting for the AI Judge to ask questions...</p>
                <p className="text-xs mt-2">Your responses will appear here</p>
              </div>
            ) : (
              messages.map((message) => <MessageBubble key={message.id} message={message} party="defendant" />)
            )}
          </div>

          <div className="p-4 border-t border-border bg-muted/30">
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {attachments.map((att) => (
                  <div key={att.id} className="flex items-center gap-2 bg-muted px-2 py-1 rounded-lg text-xs">
                    {att.type === "image" ? <ImageIcon className="w-3 h-3" /> : <FileText className="w-3 h-3" />}
                    <span className="max-w-20 truncate">{att.name}</span>
                    <button onClick={() => removeAttachment(att.id)}>
                      <X className="w-3 h-3 hover:text-destructive" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <ScrollArea className="h-40 w-full rounded-md border border-border bg-background focus-within:border-defendant">
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    canRespond ? "Present your defense to the AI Judge..." : "Wait for the judge to address you..."
                  }
                  disabled={!canRespond}
                  className="min-h-full w-full border-0 focus-visible:ring-0 resize-none bg-transparent shadow-none"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault()
                      handleSubmit(e)
                    }
                  }}
                />
              </ScrollArea>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*,.pdf,.doc,.docx,.txt"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={!canRespond || isUploading}
                    className="text-muted-foreground hover:text-defendant"
                  >
                    {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Paperclip className="w-4 h-4" />}
                  </Button>
                  <span className="text-xs text-muted-foreground">Upload evidence</span>
                </div>

                <Button
                  type="submit"
                  size="sm"
                  disabled={!canRespond || (!input.trim() && attachments.length === 0)}
                  className="bg-defendant text-white hover:bg-defendant/90"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </form>

            {!canRespond && caseState.phase !== "setup" && (
              <p className="text-xs text-center text-muted-foreground mt-2">
                {isLoading ? "AI Judge is thinking..." : "Wait for your turn to speak"}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
