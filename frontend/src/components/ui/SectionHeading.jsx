// Section heading with the brand's gold underline accent.
export default function SectionHeading({
  eyebrow,
  title,
  align = 'left',
  className = '',
  light = false,
}) {
  return (
    <div className={`${align === 'center' ? 'text-center' : ''} ${className}`}>
      {eyebrow && (
        <p
          className={`mb-2 text-sm font-semibold uppercase tracking-wider ${
            light ? 'text-gold-light' : 'text-iitblue'
          }`}
        >
          {eyebrow}
        </p>
      )}
      <h2
        className={`text-2xl font-bold sm:text-3xl ${light ? '!text-white' : ''}`}
      >
        {title}
      </h2>
      <span
        className={`mt-3 block h-1 w-12 rounded-full bg-gold ${
          align === 'center' ? 'mx-auto' : ''
        }`}
      />
    </div>
  )
}
