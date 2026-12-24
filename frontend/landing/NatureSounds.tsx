import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  type ReactNode,
  type CSSProperties,
} from "react";
import {
  CloudRain,
  Wind,
  Waves,
  Volume2,
  VolumeX,
  Pause,
  Cat,
  Bubbles,
  Brush,
  Play,
  X,
} from "lucide-react";
import { usePage } from "./model";
import { createNatureAudio, type Scene } from "./natureAudio";
import "./nature.css";

const standard = ["rain", "waves", "breeze"] as const;
const allScenes = [...standard, "cats", "slime", "carpet"] as const;
function usePlayer() {
  const [unlocked, setUnlocked] = useState(false);
  const scenes = unlocked ? allScenes : standard;
  function unlock() {
    setUnlocked(true);
  }
  const [scene, choose] = useState<Scene>(() => {
    try {
      return (
        standard.find((s) => s === localStorage.getItem("psychoai.scene")) ??
        "rain"
      );
    } catch {
      return "rain";
    }
  });
  const [volume, adjust] = useState(() => {
    try {
      const n = Number(localStorage.getItem("psychoai.volume") ?? 30);
      return n >= 0 && n <= 100 ? n : 30;
    } catch {
      return 30;
    }
  });
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const player = useRef<ReturnType<typeof createNatureAudio> | null>(null);
  const pauseTimer = useRef<number>(0);
  useEffect(() => {
    const stop = () => {
      clearTimeout(pauseTimer.current);
      void player.current?.close();
      player.current = null;
      setPlaying(false);
    };
    window.addEventListener("pagehide", stop);
    return () => {
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, []);
  function fail() {
    setFailed(true);
    setPlaying(false);
    void player.current?.close();
    player.current = null;
  }
  function toggle() {
    clearTimeout(pauseTimer.current);
    if (playing) {
      player.current?.volume(0);
      pauseTimer.current = window.setTimeout(
        () => player.current?.pause().catch(fail),
        300,
      );
      setPlaying(false);
      return;
    }
    try {
      setFailed(false);
      const audio = (player.current ??= createNatureAudio());
      Promise.all([audio.resume(), audio.select(scene)]).catch(() => {
        if (player.current === audio) fail();
      });
      audio.volume(volume);
      setPlaying(true);
    } catch {
      fail();
    }
  }
  function select(next: Scene) {
    choose(next);
    try {
      if (standard.some((s) => s === next)) {
        localStorage.setItem("psychoai.scene", next);
      }
    } catch {}
    const audio = player.current;
    if (playing && audio) {
      audio.select(next).catch(() => {
        if (player.current === audio) fail();
      });
    }
  }
  function changeVolume(value: number) {
    adjust(value);
    if (playing) player.current?.volume(value);
    try {
      localStorage.setItem("psychoai.volume", String(value));
    } catch {}
  }
  return {
    playing,
    scenes,
    unlocked,
    unlock,
    toggle,
    scene,
    select,
    volume,
    changeVolume,
    failed,
  };
}
const SoundContext = createContext<
  (ReturnType<typeof usePlayer> & { open: () => void }) | null
>(null);

export function SoundProvider({
  children,
  enabled,
}: {
  children: ReactNode;
  enabled: boolean;
}) {
  const player = usePlayer();
  const panel = useRef<HTMLDialogElement>(null);
  const { lang, t } = usePage();
  if (!enabled) return children;
  return (
    <SoundContext.Provider
      value={{ ...player, open: () => panel.current?.showModal() }}
    >
      {children}
      <dialog
        className="nature-dialog"
        ref={panel}
        dir={lang === "ar" ? "rtl" : "ltr"}
        aria-label={t("أصوات الطبيعة", "Nature sounds")}
        onClick={(e) => {
          if (e.target === panel.current) panel.current.close();
        }}
      >
        <div>
          <button
            className="nature-close"
            aria-label={t("إغلاق", "Close")}
            onClick={() => panel.current?.close()}
          >
            <X size={19} />
          </button>
          <NatureControls />
        </div>
      </dialog>
    </SoundContext.Provider>
  );
}
export function SoundButton() {
  const sound = useContext(SoundContext);
  const { t } = usePage();
  if (!sound) return null;
  const label = t("أصوات الطبيعة", "Nature sounds");
  return (
    <button
      className="nature-trigger"
      title={label}
      aria-label={label}
      aria-haspopup="dialog"
      data-playing={sound.playing}
      onClick={sound.open}
    >
      {sound.playing && sound.volume ? (
        <Volume2 size={19} />
      ) : (
        <VolumeX size={19} />
      )}
    </button>
  );
}

function WindButton({ unlock }: { unlock: () => void }) {
  const { t } = usePage();
  const taps = useRef<number[]>([]);
  return (
    <button
      type="button"
      className="wind-secret"
      aria-label={t(
        "اضغط ثلاث مرات لإظهار أصوات إضافية",
        "Tap three times to reveal more sounds",
      )}
      onClick={() => {
        const now = performance.now();
        taps.current = taps.current.filter((time) => now - time <= 1200);
        taps.current.push(now);
        if (taps.current.length === 3) {
          taps.current = [];
          unlock();
        }
      }}
    >
      <Wind size={22} />
    </button>
  );
}

export function NatureControls() {
  const sound = useContext(SoundContext);
  const { t } = usePage();
  if (!sound) return null;
  const labels = [
    t("مطر خفيف", "Gentle rain"),
    t("أمواج البحر", "Ocean waves"),
    t("نسيم هادئ", "Soft breeze"),
    t("مواء القطط", "Cat meows"),
    t("سلايم", "Slime"),
    t("تنظيف السجاد", "Carpet cleaning"),
  ];
  const title = t("أصوات الطبيعة", "Nature sounds");
  return (
    <section className="nature-controls" aria-label={title}>
      <h2>
        {sound.unlocked ? (
          <Wind size={22} />
        ) : (
          <WindButton unlock={sound.unlock} />
        )}
        {title}
      </h2>
      <div className="sound-scenes" dir="ltr">
        {sound.scenes.map((scene, i) => {
          const Icon = [CloudRain, Waves, Wind, Cat, Bubbles, Brush][i];
          return (
            <button
              key={scene}
              aria-pressed={sound.scene === scene}
              onClick={() => sound.select(scene)}
            >
              <Icon size={23} />
              {labels[i]}
            </button>
          );
        })}
      </div>
      <div className="sound-player">
        <button onClick={sound.toggle}>
          {sound.playing ? <Pause size={16} /> : <Play size={16} />}
          {sound.playing ? t("إيقاف مؤقت", "Pause") : t("تشغيل", "Play")}
        </button>
        <input
          dir="ltr"
          type="range"
          style={{ "--volume": sound.volume + "%" } as CSSProperties}
          min={0}
          max={100}
          value={sound.volume}
          aria-label={t("مستوى الصوت", "Volume")}
          aria-valuetext={sound.volume + "%"}
          onChange={(e) => sound.changeVolume(e.target.valueAsNumber)}
        />
        <bdi dir="ltr">{sound.volume}%</bdi>
      </div>
      {sound.failed && (
        <small role="alert">
          {t(
            "تعذّر تشغيل الصوت. حاول مرة أخرى.",
            "Couldn’t play audio. Try again.",
          )}
        </small>
      )}
    </section>
  );
}
