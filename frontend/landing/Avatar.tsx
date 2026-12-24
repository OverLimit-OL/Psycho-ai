import { FlameAvatarFrame } from "./FlameAvatarFrame";
import { usePage } from "./model";
import { Friend } from "./Play";
import { CoverArt } from "./studio/CoverArt";
import type { Picture } from "./preferences";

export function Avatar({ picture }: { picture: Picture }) {
  const { data } = usePage();
  const initials = data.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => Array.from(n)[0])
    .join("")
    .toUpperCase();
  return (
    <bdi className="profile-avatar" aria-hidden="true">
      {typeof picture === "string" &&
      /^data:image\/(webp|png);base64,/.test(picture) ? (
        <img src={picture} alt="" />
      ) : picture === 5 ? (
        <CoverArt />
      ) : typeof picture === "number" &&
        Number.isInteger(picture) &&
        picture >= 0 &&
        picture < 5 ? (
        <Friend i={picture} />
      ) : (
        initials
      )}
    </bdi>
  );
}

export function ProfileAvatar({
  picture,
  size = 40,
}: {
  picture: Picture;
  size?: number;
}) {
  const { showFlame, t } = usePage();
  return (
    <FlameAvatarFrame
      size={size}
      enabled={!!showFlame}
      title={t("كتبت اليوم!", "You wrote today!")}
    >
      <Avatar picture={picture} />
    </FlameAvatarFrame>
  );
}
