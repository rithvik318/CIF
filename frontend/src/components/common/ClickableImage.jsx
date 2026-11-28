import { useState } from 'react'
import Lightbox from '@/components/common/Lightbox'

export default function ClickableImage({
  src,
  alt,
  title,
  description,
  className = '',
  children,
}) {
  const [open, setOpen] = useState(false)

  const handleClick = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setOpen(true)
  }

  return (
    <>
      {children ? (
        <div
          onClick={handleClick}
          className="cursor-zoom-in"
        >
          {children}
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          className={`${className} cursor-zoom-in`}
          onClick={handleClick}
        />
      )}

      <Lightbox
        open={open}
        onClose={() => setOpen(false)}
        src={src}
        title={title}
        description={description}
      />
    </>
  )
}