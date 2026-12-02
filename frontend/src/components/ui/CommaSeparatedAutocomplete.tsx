'use client'

import React, { useState, useRef, useEffect, useMemo } from 'react'

interface CommaSeparatedAutocompleteProps {
  value: string
  onChange: (value: string) => void
  suggestions: string[]
  placeholder?: string
  className?: string
  name?: string
  id?: string
  required?: boolean
  disabled?: boolean
  singleValue?: boolean
}

export function CommaSeparatedAutocomplete({
  value = '',
  onChange,
  suggestions = [],
  placeholder = '',
  className = '',
  name,
  id,
  required = false,
  disabled = false,
  singleValue = false
}: CommaSeparatedAutocompleteProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Extraer el fragmento que se está escribiendo tras la última coma (o valor completo si singleValue)
  const { currentFragment, lastCommaIndex, alreadyAddedLower } = useMemo(() => {
    const rawValue = value || ''
    if (singleValue) {
      return {
        currentFragment: rawValue.trim(),
        lastCommaIndex: -1,
        alreadyAddedLower: new Set<string>()
      }
    }

    const lastComma = rawValue.lastIndexOf(',')
    const fragment = (lastComma >= 0 ? rawValue.slice(lastComma + 1) : rawValue).trim()
    
    // Solo consideramos agregados los términos previos
    const alreadyAdded = new Set<string>()
    const prevSegments = lastComma >= 0 
      ? rawValue.slice(0, lastComma).split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
      : []
    prevSegments.forEach(s => alreadyAdded.add(s))

    return {
      currentFragment: fragment,
      lastCommaIndex: lastComma,
      alreadyAddedLower: alreadyAdded
    }
  }, [value, singleValue])

  // Filtrar sugerencias
  const filteredSuggestions = useMemo(() => {
    if (!suggestions || suggestions.length === 0) return []

    const query = currentFragment.toLowerCase()
    
    // Opciones no añadidas previamente
    const available = suggestions.filter(s => {
      const clean = s.trim()
      return clean.length > 0 && !alreadyAddedLower.has(clean.toLowerCase())
    })

    // En modo singleValue, si el valor actual coincide exactamente con una sugerencia o está vacío,
    // mostrar todas las opciones para permitir cambiar rápidamente de ubicación sin borrar primero
    if (!query || (singleValue && available.some(s => s.trim().toLowerCase() === query))) {
      return available.slice(0, 12)
    }

    // Filtrar por coincidencia
    const matching = available.filter(s => s.toLowerCase().includes(query))

    // Ordenar: las que empiezan con la consulta primero
    matching.sort((a, b) => {
      const aStarts = a.toLowerCase().startsWith(query)
      const bStarts = b.toLowerCase().startsWith(query)
      if (aStarts && !bStarts) return -1
      if (!aStarts && bStarts) return 1
      return a.localeCompare(b)
    })

    return matching.slice(0, 8)
  }, [suggestions, currentFragment, alreadyAddedLower, singleValue])

  // Cerrar al hacer clic fuera
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
        setHighlightedIndex(-1)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSelect = (selectedText: string) => {
    const rawValue = value || ''
    let newValue = ''

    if (singleValue) {
      newValue = selectedText
    } else if (lastCommaIndex >= 0) {
      const prefix = rawValue.slice(0, lastCommaIndex + 1).trimEnd()
      newValue = `${prefix} ${selectedText}, `
    } else {
      newValue = `${selectedText}, `
    }

    onChange(newValue)
    setIsOpen(false)
    setHighlightedIndex(-1)

    // Reenfocar el input
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus()
        inputRef.current.setSelectionRange(newValue.length, newValue.length)
      }
    }, 0)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || filteredSuggestions.length === 0) {
      if (e.key === 'ArrowDown' && filteredSuggestions.length > 0) {
        setIsOpen(true)
        setHighlightedIndex(0)
        e.preventDefault()
      }
      return
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightedIndex(prev => (prev < filteredSuggestions.length - 1 ? prev + 1 : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightedIndex(prev => (prev > 0 ? prev - 1 : filteredSuggestions.length - 1))
    } else if (e.key === 'Enter') {
      if (highlightedIndex >= 0 && highlightedIndex < filteredSuggestions.length) {
        e.preventDefault()
        handleSelect(filteredSuggestions[highlightedIndex])
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false)
      setHighlightedIndex(-1)
    }
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <input
        ref={inputRef}
        type="text"
        id={id}
        name={name}
        required={required}
        disabled={disabled}
        placeholder={placeholder}
        className={className}
        value={value}
        onChange={e => {
          onChange(e.target.value)
          setIsOpen(true)
          setHighlightedIndex(-1)
        }}
        onFocus={() => {
          if (filteredSuggestions.length > 0) {
            setIsOpen(true)
          }
        }}
        onKeyDown={handleKeyDown}
        autoComplete="off"
      />

      {isOpen && filteredSuggestions.length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-xl shadow-2xl max-h-60 overflow-y-auto custom-scrollbar p-1.5 animate-in fade-in zoom-in-95 duration-150">
          <div className="px-2.5 py-1 text-[0.75em] font-black uppercase tracking-wider text-gray-500 dark:text-zinc-400 border-b border-gray-100 dark:border-zinc-800 mb-1 flex items-center justify-between">
            <span>Sugerencias disponibles</span>
            <span className="text-[0.85em] font-normal lowercase opacity-70">selecciona o usa ↑↓</span>
          </div>
          <div className="space-y-0.5">
            {filteredSuggestions.map((suggestion, idx) => {
              const isHighlighted = idx === highlightedIndex
              return (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => handleSelect(suggestion)}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  className={`w-full text-left px-3 py-2 text-sm font-bold rounded-lg transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                    isHighlighted
                      ? 'bg-red-50 dark:bg-red-950/50 text-[#cb3327] dark:text-[#ef4b3a]'
                      : 'text-gray-800 dark:text-zinc-200 hover:bg-gray-100 dark:hover:bg-zinc-800/80 hover:text-black dark:hover:text-white'
                  }`}
                >
                  <span className="truncate">{suggestion}</span>
                  <span className="text-xs opacity-60 font-mono shrink-0">+ agregar</span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
