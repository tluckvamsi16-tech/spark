import React, { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useApp, useData } from '../state/AppContext';
import { makeRng } from '../engine/mentalMath';
import { Button, Card, Row, Screen, T } from '../components/ui';
import { KaiSays } from '../components/ScenePlayer';
import { radius, spacing } from '../theme/tokens';

type Phase = 'ready' | 'show' | 'input' | 'between' | 'over';
const SIZE = 4;
const START = 3;

/**
 * Memory Grid: watch a sequence of tiles light up, then repeat it.
 * Each round adds one tile. Trains working memory and attention.
 */
export default function MemoryGame() {
  const { repo, colors, notifyChanged } = useApp();
  const { data: best } = useData((r) => r.bestGym('memory'));
  const [phase, setPhase] = useState<Phase>('ready');
  const [seq, setSeq] = useState<number[]>([]);
  const [lit, setLit] = useState<number | null>(null);
  const [pos, setPos] = useState(0);
  const [wrongCell, setWrongCell] = useState<number | null>(null);
  const rng = useRef(makeRng(Date.now()));
  const started = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const play = (s: number[]) => {
    setPhase('show');
    setPos(0);
    s.forEach((cell, k) => {
      timers.current.push(setTimeout(() => setLit(cell), 500 + k * 750));
      timers.current.push(setTimeout(() => setLit(null), 500 + k * 750 + 550));
    });
    timers.current.push(setTimeout(() => setPhase('input'), 500 + s.length * 750));
  };

  const nextSeq = (len: number) => {
    const s: number[] = [];
    while (s.length < len) {
      const c = rng.current.int(0, SIZE * SIZE - 1);
      if (c !== s[s.length - 1]) s.push(c);
    }
    return s;
  };

  const start = () => {
    started.current = Date.now();
    setWrongCell(null);
    const s = nextSeq(START);
    setSeq(s);
    play(s);
  };

  const tap = async (cell: number) => {
    if (phase !== 'input') return;
    setLit(cell);
    timers.current.push(setTimeout(() => setLit(null), 180));
    if (cell !== seq[pos]) {
      setWrongCell(cell);
      setPhase('over');
      const level = seq.length - 1;
      try {
        await repo.recordGym('memory', level, level, Date.now() - started.current);
        notifyChanged();
      } catch {
        /* non-fatal */
      }
      return;
    }
    if (pos + 1 === seq.length) {
      setPhase('between');
      let c = rng.current.int(0, SIZE * SIZE - 1);
      if (c === seq[seq.length - 1]) c = (c + 1 + rng.current.int(0, SIZE * SIZE - 2)) % (SIZE * SIZE);
      const s = [...seq, c];
      timers.current.push(setTimeout(() => { setSeq(s); play(s); }, 900));
    } else setPos(pos + 1);
  };

  const level = phase === 'over' ? seq.length - 1 : seq.length;
  const message =
    phase === 'ready' ? 'Watch the tiles light up, then tap them in the same order. Each round adds one more!'
    : phase === 'show' ? 'Watch carefully…'
    : phase === 'input' ? `Your turn: ${pos} of ${seq.length}`
    : phase === 'between' ? 'Correct! One more tile coming…'
    : `You remembered ${level} tile${level === 1 ? '' : 's'}. Many adults reach about 5 or 6.`;

  return (
    <Screen edges={[]}>
      <T variant="title" accessibilityRole="header">Memory Grid</T>
      <Row gap={spacing.lg}>
        <T variant="label" muted>Level {phase === 'ready' ? '—' : level}</T>
        <T variant="label" muted>Best {best?.best ?? 0}</T>
      </Row>
      <View style={{ marginVertical: spacing.md }}>
        <KaiSays mood={phase === 'over' ? (level >= 7 ? 'proud' : 'think') : phase === 'between' ? 'wow' : 'happy'} text={message} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignSelf: 'center', width: '100%', maxWidth: 360 }}>
        {Array.from({ length: SIZE * SIZE }, (_, cell) => {
          const on = lit === cell;
          const bad = wrongCell === cell;
          const expected = phase === 'over' && cell === seq[pos];
          return (
            <Pressable
              key={cell}
              onPress={() => void tap(cell)}
              disabled={phase !== 'input'}
              accessibilityRole="button"
              accessibilityLabel={`Tile row ${Math.floor(cell / SIZE) + 1}, column ${(cell % SIZE) + 1}`}
              style={{
                width: '22.5%', aspectRatio: 1, borderRadius: radius.md,
                backgroundColor: bad ? colors.danger : on ? colors.warning : expected ? colors.success : colors.surfaceAlt,
                borderWidth: 1, borderColor: colors.border,
              }}
            />
          );
        })}
      </View>
      <View style={{ marginTop: spacing.lg }}>
        {phase === 'ready' || phase === 'over' ? <Button label={phase === 'over' ? 'Play again' : 'Start'} icon="play" onPress={start} /> : null}
        {phase === 'over' ? (
          <Card tone="alt" style={{ marginTop: spacing.md }}>
            <T variant="small">
              Tip: chunk the sequence into a shape or path (“top row, then down the side”), like remembering a phone number in
              groups. Chunking is how memory experts stretch working memory.
            </T>
          </Card>
        ) : null}
      </View>
    </Screen>
  );
}
