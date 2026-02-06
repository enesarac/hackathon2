export function BackgroundEffects() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden">
      {/* Gradient orbs */}
      <div
        className="bg-orb w-96 h-96 bg-cyan-500/20 -top-48 -left-48"
        style={{ animationDelay: '0s' }}
      />
      <div
        className="bg-orb w-[500px] h-[500px] bg-purple-500/20 top-1/3 -right-64"
        style={{ animationDelay: '-2s' }}
      />
      <div
        className="bg-orb w-80 h-80 bg-pink-500/15 bottom-20 left-1/4"
        style={{ animationDelay: '-4s' }}
      />
      
      {/* Grid pattern */}
      <div
        className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage: `
            linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)
          `,
          backgroundSize: '50px 50px',
        }}
      />
    </div>
  );
}
