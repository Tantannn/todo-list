import { motion } from 'motion/react'
import type { ReactNode } from 'react'

const REVEAL_PX = 96
const DELETE_AT_PX = 72

type Props = { readonly onDelete: () => void; readonly children: ReactNode }

/** Swipe left past the threshold deletes, otherwise snaps back. Vertical scroll stays native (direction lock + pan-y). */
export const SwipeToDelete = ({ onDelete, children }: Props) => (
  <div className="relative overflow-hidden rounded-lg">
    <div
      aria-hidden
      className="absolute inset-0 flex items-center justify-end bg-danger px-4 text-sm font-medium text-white"
    >
      Delete
    </div>
    <motion.div
      drag="x"
      dragDirectionLock
      dragConstraints={{ left: -REVEAL_PX, right: 0 }}
      dragElastic={{ left: 0.3, right: 0 }}
      dragSnapToOrigin
      onDragEnd={(_, info) => {
        if (info.offset.x < -DELETE_AT_PX) onDelete()
      }}
      className="relative touch-pan-y bg-surface"
    >
      {children}
    </motion.div>
  </div>
)
