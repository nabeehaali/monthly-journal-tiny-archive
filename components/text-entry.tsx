"use client"

import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useState } from "react"

interface TextEntryProps {
  value: string
  onChange: (value: string, font?: string) => void
  selectedFont?: string
}

export function TextEntry({ value, onChange, selectedFont = "font-sans" }: TextEntryProps) {
  const [font, setFont] = useState(selectedFont)

  const fonts = [
    { value: "font-sans", label: "Sans Serif", style: "font-sans" },
    { value: "font-serif", label: "Serif", style: "font-serif" },
    { value: "font-mono", label: "Monospace", style: "font-mono" },
    { value: "font-handwriting", label: "Handwriting", style: "font-[cursive]" },
    { value: "font-display", label: "Display", style: "font-[fantasy]" },
  ]

  function handleFontChange(newFont: string) {
    setFont(newFont)
    onChange(value, newFont)
  }

  const currentFont = fonts.find((f) => f.value === font) || fonts[0]

  return (
    <div className="h-full p-4 flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <Label htmlFor="font-select" className="text-sm font-medium whitespace-nowrap">
          Font Style
        </Label>
        <Select value={font} onValueChange={handleFontChange}>
          <SelectTrigger id="font-select" className="w-[180px] transition-all duration-200">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {fonts.map((fontOption) => (
              <SelectItem key={fontOption.value} value={fontOption.value} className={fontOption.style}>
                {fontOption.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value, font)}
        placeholder="Write your thoughts for this day..."
        className={`flex-1 min-h-[400px] text-base leading-relaxed resize-none focus-visible:ring-2 transition-all duration-200 ${currentFont.style}`}
      />
    </div>
  )
}
