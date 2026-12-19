import { motion } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { cn } from '../../lib/utils'
import type { ClubCategory } from '../../data/types'

const categories: (ClubCategory | 'All')[] = [
  'All', 'Media', 'Academic', 'Business', 'Community', 'Arts', 'Sports', 'Technology',
]

interface CategoryFilterProps {
  selected: ClubCategory | 'All'
  onChange: (c: ClubCategory | 'All') => void
}

export function CategoryFilter({ selected, onChange }: CategoryFilterProps) {
  const { isDark } = useTheme()

  return (
    <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none" style={{ scrollbarWidth: 'none' }}>
      {categories.map((cat) => {
        const active = selected === cat
        return (
          <motion.button
            key={cat}
            whileTap={{ scale: 0.95 }}
            onClick={() => onChange(cat)}
            className={cn(
              'flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold font-body transition-all duration-200',
              active
                ? 'bg-[#EA580C] text-white shadow-sm'
                : isDark
                ? 'bg-[#2A201A] text-[#A8978B] border border-[#362A22]'
                : 'bg-[#FFFFFF] text-[#5C5650] border border-[#F0D8C8] shadow-sm'
            )}
          >
            {cat}
          </motion.button>
        )
      })}
    </div>
  )
}
