import { Search, X } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { cn } from '../../lib/utils'

interface SearchBarProps {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  className?: string
}

export function SearchBar({ value, onChange, placeholder = 'Search...', className }: SearchBarProps) {
  const { isDark } = useTheme()

  return (
    <div
      className={cn(
        'flex items-center gap-3 px-4 py-3 rounded-2xl border',
        isDark
          ? 'bg-[#2A201A] border-[#362A22]'
          : 'bg-[#FFFFFF] border-[#F0D8C8] shadow-sm',
        className
      )}
    >
      <Search size={18} className="text-[#C2410C]" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(
          'flex-1 bg-transparent text-sm outline-none font-body',
          isDark ? 'text-white placeholder:text-[#7A6B61]' : 'text-[#1C120D] placeholder:text-[#A8978B]'
        )}
      />
      {value && (
        <button onClick={() => onChange('')}>
          <X size={16} className={isDark ? 'text-[#7A6B61]' : 'text-[#A8978B]'} />
        </button>
      )}
    </div>
  )
}
