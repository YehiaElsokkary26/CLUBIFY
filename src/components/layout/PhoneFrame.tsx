interface PhoneFrameProps {
  children: React.ReactNode
}

/** A drawing of a phone around the app on a computer; nothing on a real phone (see index.css). */
export function PhoneFrame({ children }: PhoneFrameProps) {
  return (
    <div className="phone-page" style={{ background: 'var(--page)' }}>
      <div className="phone-frame" style={{ background: 'var(--background)' }}>
        {/* Status bar notch */}
        <div className="phone-notch" />
        <div className="h-full">{children}</div>
      </div>
    </div>
  )
}
