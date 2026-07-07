import twemoji from "twemoji";

const TWEMOJI_BASE = "https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/svg/";

interface EmojiProps {
  emoji: string;
  size?: number;
  className?: string;
}

export function Emoji({ emoji, size = 20, className = "" }: EmojiProps) {
  const codepoint = twemoji.convert.toCodePoint(emoji.trim());
  return (
    <img
      src={`${TWEMOJI_BASE}${codepoint}.svg`}
      alt={emoji}
      draggable={false}
      className={`inline-block align-[-0.2em] ${className}`}
      style={{ width: size, height: size }}
      onError={e => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
    />
  );
}
