"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Scale, Key, Shield, Sparkles } from "lucide-react"

interface ApiKeyModalProps {
  onSubmit: (key: string) => void
}

export function ApiKeyModal({ onSubmit }: ApiKeyModalProps) {
  const [key, setKey] = useState("")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (key.trim()) {
      onSubmit(key.trim())
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center space-y-4">
          <div className="mx-auto w-20 h-20 rounded-full bg-judge/10 flex items-center justify-center border-2 border-judge">
            <Scale className="w-10 h-10 text-judge" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">AI Judge</h1>
          <p className="text-muted-foreground">
            Revolutionary AI-powered courtroom simulation for fair dispute resolution
          </p>
        </div>

        <div className="bg-card border border-border rounded-xl p-6 space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <Shield className="w-4 h-4 text-judge" />
              <span>Your API key is stored locally and never sent to our servers</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <Sparkles className="w-4 h-4 text-judge" />
              <span>Powered by Gemini 2.5 Flash with search grounding</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground flex items-center gap-2">
                <Key className="w-4 h-4" />
                Google AI API Key
              </label>
              <Input
                type="password"
                placeholder="Enter your Gemini API key..."
                value={key}
                onChange={(e) => setKey(e.target.value)}
                className="bg-muted border-border focus:border-judge focus:ring-judge"
              />
              <p className="text-xs text-muted-foreground">
                Get your API key from{" "}
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-judge hover:underline"
                >
                  Google AI Studio
                </a>
              </p>
            </div>

            <Button
              type="submit"
              disabled={!key.trim()}
              className="w-full bg-judge text-judge-foreground hover:bg-judge/90"
            >
              Enter Courtroom
            </Button>
          </form>
        </div>

        <p className="text-xs text-center text-muted-foreground">
          This is a simulation for educational and entertainment purposes only.
          <br />
          Not a substitute for professional legal advice.
        </p>
      </div>
    </div>
  )
}
