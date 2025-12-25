"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Upload, X } from "lucide-react"
import { cn } from "@/lib/utils"

interface ImageUploadProps {
  value: string | null
  onChange: (value: string | null) => void
  date: Date
}

export function ImageUpload({ value, onChange, date }: ImageUploadProps) {
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    console.log("[v0] ImageUpload - value changed, exists:", !!value, "length:", value?.length || 0)
  }, [value])

  function handleFileSelect(file: File) {
    console.log("[v0] ImageUpload - File selected:", file.name, file.type, file.size)
    const reader = new FileReader()
    reader.onload = (e) => {
      const result = e.target?.result as string
      console.log("[v0] ImageUpload - FileReader loaded, result length:", result.length)
      onChange(result)
    }
    reader.readAsDataURL(file)
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setIsDragging(false)

    const file = e.dataTransfer.files[0]
    if (file && file.type.startsWith("image/")) {
      handleFileSelect(file)
    }
  }

  function handleFileInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      handleFileSelect(file)
    }
  }

  console.log("[v0] ImageUpload render - showing:", value ? "IMAGE" : "UPLOAD_AREA")

  return (
    <div className="h-full flex flex-col gap-4 p-4">
      <div className="flex-1 flex items-center justify-center">
        {value ? (
          <div className="relative w-full h-full min-h-[350px] group">
            <div className="relative w-full h-full transition-all duration-300 rounded-lg overflow-hidden bg-muted">
              <img src={value || "/placeholder.svg"} alt="Journal entry" className="w-full h-full object-contain" />
            </div>
            <Button
              variant="destructive"
              size="icon"
              className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              onClick={() => onChange(null)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={cn(
              "w-full h-full min-h-[400px] border-2 border-dashed rounded-lg",
              "flex flex-col items-center justify-center gap-4 p-8 transition-all duration-300",
              isDragging
                ? "border-primary bg-primary/5 scale-105"
                : "border-muted-foreground/25 hover:border-primary/50",
            )}
          >
            <Upload
              className={cn(
                "h-12 w-12 transition-colors duration-300",
                isDragging ? "text-primary" : "text-muted-foreground",
              )}
            />
            <div className="text-center">
              <p className="text-lg font-medium mb-1">Upload an image</p>
              <p className="text-sm text-muted-foreground mb-4">Drag and drop or click to browse</p>
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="transition-transform duration-200 hover:scale-105"
              >
                Choose File
              </Button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileInputChange}
            />
          </div>
        )}
      </div>
    </div>
  )
}
