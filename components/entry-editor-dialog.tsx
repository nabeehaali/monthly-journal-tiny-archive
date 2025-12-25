"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { ImageIcon, PencilIcon, TypeIcon, Trash2 } from "lucide-react"
import { ImageUpload } from "@/components/image-upload"
import { DrawingCanvas } from "@/components/drawing-canvas"
import { TextEntry } from "@/components/text-entry"

interface EntryEditorDialogProps {
  day: number
  month: number
  year: number
  existingEntry?: any
  onClose: () => void
  onSave: () => void
}

export function EntryEditorDialog({ day, month, year, existingEntry, onClose, onSave }: EntryEditorDialogProps) {
  const [activeTab, setActiveTab] = useState<string>(existingEntry?.entry_type || "image")
  const [imageData, setImageData] = useState<string | null>(existingEntry?.image_url || null)
  const [textFont, setTextFont] = useState<string>(existingEntry?.text_font || "font-sans")
  const [drawingData, setDrawingData] = useState<any>(existingEntry?.drawing_data || null)
  const [textData, setTextData] = useState<string>(existingEntry?.text_content || "")
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const monthName = new Date(year, month, day).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  })

  function handleSave() {
    console.log("[v0] Saving entry, activeTab:", activeTab)
    console.log("[v0] Drawing data:", drawingData)
    console.log("[v0] Image data:", imageData)
    console.log("[v0] Text data:", textData)

    setIsSaving(true)

    const storageKey = `journal-${year}-${month + 1}`
    const stored = localStorage.getItem(storageKey)
    const allEntries = stored ? JSON.parse(stored) : {}

    allEntries[day] = {
      entry_type: activeTab,
      text_content: activeTab === "text" ? textData : null,
      text_font: activeTab === "text" ? textFont : null,
      image_url: activeTab === "image" ? imageData : null,
      drawing_data: activeTab === "drawing" ? drawingData : null,
      updated_at: new Date().toISOString(),
    }

    console.log("[v0] Saving entry for day", day, ":", allEntries[day])
    localStorage.setItem(storageKey, JSON.stringify(allEntries))

    setTimeout(() => {
      setIsSaving(false)
      onSave()
      onClose()
    }, 300)
  }

  function handleDelete() {
    if (!existingEntry) return

    setIsDeleting(true)

    const storageKey = `journal-${year}-${month + 1}`
    const stored = localStorage.getItem(storageKey)

    if (stored) {
      const allEntries = JSON.parse(stored)
      delete allEntries[day]
      localStorage.setItem(storageKey, JSON.stringify(allEntries))
    }

    setTimeout(() => {
      setIsDeleting(false)
      onSave()
      onClose()
    }, 300)
  }

  const hasContent =
    (activeTab === "image" && imageData) ||
    (activeTab === "drawing" && drawingData) ||
    (activeTab === "text" && textData.trim())

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-2xl">{monthName}</DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
          <TabsList className="grid w-full grid-cols-3 mb-4">
            <TabsTrigger value="image" className="flex items-center gap-2">
              <ImageIcon className="h-4 w-4" />
              Image
            </TabsTrigger>
            <TabsTrigger value="drawing" className="flex items-center gap-2">
              <PencilIcon className="h-4 w-4" />
              Draw
            </TabsTrigger>
            <TabsTrigger value="text" className="flex items-center gap-2">
              <TypeIcon className="h-4 w-4" />
              Text
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 min-h-0 overflow-auto">
            <TabsContent value="image" className="mt-0 h-full">
              <ImageUpload value={imageData} onChange={setImageData} date={new Date(year, month, day)} />
            </TabsContent>

            <TabsContent value="drawing" className="mt-0 h-full">
              <DrawingCanvas value={drawingData} onChange={setDrawingData} />
            </TabsContent>

            <TabsContent value="text" className="mt-0 h-full">
              <TextEntry
                value={textData}
                onChange={(text, font) => {
                  setTextData(text)
                  if (font) setTextFont(font)
                }}
                selectedFont={textFont}
              />
            </TabsContent>
          </div>
        </Tabs>

        <div className="flex gap-2 pt-4 border-t">
          {existingEntry && (
            <Button variant="destructive" onClick={handleDelete} disabled={isDeleting} className="mr-auto">
              <Trash2 className="h-4 w-4 mr-2" />
              {isDeleting ? "Deleting..." : "Delete"}
            </Button>
          )}
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving || !hasContent}>
            {isSaving ? "Saving..." : "Save Entry"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
