import { MaterialIcons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Logo from './Logo';

const C = {
  navy: '#0B1F3A',
  navySoft: '#1E3A5F',
  blue: '#2563EB',
  blueSoft: '#60A5FA',
  blueLight: '#93C5FD',
  teal: '#2DD4BF',
  amber: '#FBBF24',
  muted: '#B6C6D8',
};

// Timeline (ms). The splash lasts roughly 3.8s in total.
const T = {
  trackStart: 300,
  trackEnd: 2800,
  nodes: [400, 1500, 2700],
  hold: 600,
  outro: 400,
};

// Floating job-card silhouettes behind everything: [left %, size, opacity, duration ms, start 0-1]
const CARDS = [
  [-4, 0.4, 0.9, 13000, 0.15],
  [62, 0.36, 0.7, 15000, 0.6],
  [30, 0.28, 0.5, 18000, 0.3],
  [70, 0.3, 0.45, 20000, 0.7],
  [8, 0.3, 0.5, 17000, 0.65],
  [40, 0.4, 0.8, 12000, 0.5],
];

const STEPS = [
  { label: 'Applied', color: C.blueSoft },
  { label: 'Reviewed', color: C.teal },
  { label: 'Interview', color: C.amber },
];

const loop = (anim) => Animated.loop(anim);
const linear = (value, duration, extra = {}) =>
  Animated.timing(value, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true, ...extra });

const FloatingCard = ({ spec, progress, width, height, u }) => {
  const [left, size, opacity] = spec;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        s.card,
        {
          left: (width * left) / 100,
          width: u * size,
          opacity,
          transform: [
            { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [height * 1.05, -height * 0.4] }) },
            { rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['-3deg', '3deg'] }) },
          ],
        },
      ]}
    >
      <View style={s.cardTop}>
        <View style={s.cardAvatar} />
        <View style={{ flex: 1 }}>
          <View style={[s.cardBar, { width: '80%' }]} />
          <View style={[s.cardBar, { width: '55%', marginTop: 6, height: 6, opacity: 0.6 }]} />
        </View>
      </View>
      <View style={s.cardChips}>
        <View style={[s.cardChip, { width: 42, backgroundColor: 'rgba(96, 165, 250, 0.35)' }]} />
        <View style={[s.cardChip, { width: 34 }]} />
      </View>
    </Animated.View>
  );
};

const SplashScreen = ({ onAnimationEnd }) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  // One size unit drives every dimension, so the layout scales from small phones to tablets.
  const u = Math.max(260, Math.min(520, Math.min(width, height * 0.62)));
  const stage = u * 0.62;
  const tile = u * 0.31;
  const trackW = Math.min(300, width * 0.76);
  const lineW = trackW - 28;
  const headline = Math.max(26, Math.min(40, u * 0.078));
  const tagline = Math.max(13, Math.min(17, u * 0.036));

  // Keep the latest callback in a ref so the animation does not restart when the parent re-renders.
  const endRef = useRef(onAnimationEnd);
  useEffect(() => {
    endRef.current = onAnimationEnd;
  }, [onAnimationEnd]);

  const v = useRef(null);
  if (!v.current) {
    v.current = {
      master: new Animated.Value(1),
      logoScale: new Animated.Value(0.4),
      logoFade: new Animated.Value(0),
      logoSpin: new Animated.Value(0),
      sheen: new Animated.Value(0),
      glow: new Animated.Value(0),
      ripples: [new Animated.Value(0), new Animated.Value(0), new Animated.Value(0)],
      orbit: new Animated.Value(0),
      ring: new Animated.Value(0),
      words: [new Animated.Value(0), new Animated.Value(0), new Animated.Value(0)],
      tagline: new Animated.Value(0),
      tracker: new Animated.Value(0),
      track: new Animated.Value(0), // drives width, so it cannot use the native driver
      nodes: [new Animated.Value(0), new Animated.Value(0), new Animated.Value(0)],
      ping: new Animated.Value(0),
      cards: CARDS.map((c) => new Animated.Value(c[4])),
    };
  }
  const a = v.current;

  useEffect(() => {
    let cancelled = false;
    const running = [];
    const run = (anim) => {
      running.push(anim);
      anim.start();
    };

    const finish = () => {
      if (!cancelled && endRef.current) endRef.current();
    };

    const setup = async () => {
      let reduce = false;
      try {
        reduce = await AccessibilityInfo.isReduceMotionEnabled();
      } catch (e) {
        reduce = false;
      }
      if (cancelled) return;

      if (reduce) {
        // Reduced motion: show the finished screen, then hand off.
        a.logoScale.setValue(1);
        a.logoFade.setValue(1);
        a.logoSpin.setValue(1);
        a.words.forEach((w) => w.setValue(1));
        a.tagline.setValue(1);
        a.tracker.setValue(1);
        a.track.setValue(1);
        a.nodes.forEach((n) => n.setValue(1));
        a.glow.setValue(1);
        run(
          Animated.sequence([
            Animated.delay(1200),
            Animated.timing(a.master, { toValue: 0, duration: T.outro, useNativeDriver: true }),
          ])
        );
        const t = setTimeout(finish, 1200 + T.outro);
        running.push({ stop: () => clearTimeout(t) });
        return;
      }

      // Ambient motion (loops until the screen unmounts)
      a.cards.forEach((val, i) => {
        const [, , , duration, start] = CARDS[i];
        run(
          Animated.sequence([
            linear(val, duration * (1 - start)),
            loop(
              Animated.sequence([
                Animated.timing(val, { toValue: 0, duration: 0, useNativeDriver: true }),
                linear(val, duration),
              ])
            ),
          ])
        );
      });
      run(loop(linear(a.orbit, 9000)));
      run(loop(linear(a.ring, 24000)));
      run(
        loop(
          Animated.sequence([
            Animated.timing(a.glow, { toValue: 1, duration: 1800, useNativeDriver: true }),
            Animated.timing(a.glow, { toValue: 0, duration: 1800, useNativeDriver: true }),
          ])
        )
      );
      a.ripples.forEach((val, i) => {
        run(
          Animated.sequence([
            Animated.delay(i * 1200),
            loop(
              Animated.timing(val, {
                toValue: 1,
                duration: 3600,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
              })
            ),
          ])
        );
      });

      // Intro
      run(
        Animated.parallel([
          Animated.timing(a.logoFade, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.spring(a.logoScale, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }),
          Animated.timing(a.logoSpin, {
            toValue: 1,
            duration: 700,
            easing: Easing.out(Easing.back(1.4)),
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.delay(700),
            Animated.timing(a.sheen, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          ]),
          ...a.words.map((w, i) =>
            Animated.sequence([
              Animated.delay(500 + i * 200),
              Animated.timing(w, { toValue: 1, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
            ])
          ),
          Animated.sequence([
            Animated.delay(1200),
            Animated.timing(a.tagline, { toValue: 1, duration: 600, useNativeDriver: true }),
          ]),
          Animated.sequence([
            Animated.delay(200),
            Animated.timing(a.tracker, { toValue: 1, duration: 400, useNativeDriver: true }),
          ]),
        ])
      );

      // Stage tracker: fill the line, pop each step, ping the last one
      run(
        Animated.sequence([
          Animated.delay(T.trackStart),
          Animated.timing(a.track, {
            toValue: 1,
            duration: T.trackEnd - T.trackStart,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false,
          }),
        ])
      );
      a.nodes.forEach((val, i) => {
        run(
          Animated.sequence([
            Animated.delay(T.nodes[i]),
            Animated.spring(val, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
          ])
        );
      });
      run(
        Animated.sequence([
          Animated.delay(T.nodes[2] + 100),
          Animated.timing(a.ping, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        ])
      );

      // Exit
      run(
        Animated.sequence([
          Animated.delay(T.nodes[2] + 700 + T.hold),
          Animated.timing(a.master, { toValue: 0, duration: T.outro, useNativeDriver: true }),
        ])
      );
      const t = setTimeout(finish, T.nodes[2] + 700 + T.hold + T.outro);
      running.push({ stop: () => clearTimeout(t) });
    };

    setup();

    return () => {
      cancelled = true;
      running.forEach((r) => r.stop && r.stop());
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const spin = (val, from, to) => val.interpolate({ inputRange: [0, 1], outputRange: [from, to] });

  return (
    <View style={s.container}>
      <Animated.View style={[s.fill, { opacity: a.master }]}>
        {/* Floating job cards */}
        {CARDS.map((spec, i) => (
          <FloatingCard key={i} spec={spec} progress={a.cards[i]} width={width} height={height} u={u} />
        ))}

        <View
          style={[
            s.content,
            { paddingTop: insets.top, paddingBottom: height * 0.16 + insets.bottom, gap: u * 0.045 },
          ]}
        >
          {/* Stage: glow, ripples, rings, orbit, logo */}
          <View style={{ width: stage, height: stage }}>
            <Animated.View
              style={[
                s.centered,
                {
                  width: stage * 1.5,
                  height: stage * 1.5,
                  borderRadius: stage * 0.75,
                  left: -stage * 0.25,
                  top: -stage * 0.25,
                  backgroundColor: C.navySoft,
                  opacity: spin(a.glow, 0.25, 0.5),
                },
              ]}
            />

            {a.ripples.map((val, i) => (
              <Animated.View
                key={i}
                style={[
                  s.centered,
                  s.ripple,
                  {
                    width: tile,
                    height: tile,
                    borderRadius: u * 0.1,
                    left: (stage - tile) / 2,
                    top: (stage - tile) / 2,
                    opacity: spin(val, 0.5, 0),
                    transform: [{ scale: spin(val, 1, 3.4) }],
                  },
                ]}
              />
            ))}

            <Animated.View
              style={[
                s.centered,
                s.dashedRing,
                {
                  width: stage * 0.9,
                  height: stage * 0.9,
                  borderRadius: stage * 0.45,
                  left: stage * 0.05,
                  top: stage * 0.05,
                  transform: [{ rotate: spin(a.ring, '0deg', '-360deg') }],
                },
              ]}
            />

            <Animated.View
              style={[
                s.centered,
                { width: stage, height: stage, transform: [{ rotate: spin(a.orbit, '0deg', '360deg') }] },
              ]}
            >
              {[
                ['0deg', C.blueSoft],
                ['120deg', C.teal],
                ['240deg', C.amber],
              ].map(([deg, color]) => (
                <View
                  key={deg}
                  style={[StyleSheet.absoluteFill, { alignItems: 'center', transform: [{ rotate: deg }] }]}
                >
                  <View style={[s.dot, { backgroundColor: color }]} />
                </View>
              ))}
            </Animated.View>

            <Animated.View
              style={[
                s.logoTile,
                {
                  width: tile,
                  height: tile,
                  borderRadius: u * 0.095,
                  left: (stage - tile) / 2,
                  top: (stage - tile) / 2,
                  opacity: a.logoFade,
                  transform: [{ scale: a.logoScale }, { rotate: spin(a.logoSpin, '-12deg', '0deg') }],
                },
              ]}
            >
              <Animated.View
                pointerEvents="none"
                style={[
                  s.sheen,
                  {
                    height: tile * 1.4,
                    width: tile * 0.3,
                    transform: [{ translateX: spin(a.sheen, -tile * 0.5, tile * 1.5) }, { rotate: '20deg' }],
                  },
                ]}
              />
              <Logo size={tile * 0.62} />
            </Animated.View>
          </View>

          {/* Headline */}
          <View style={{ alignItems: 'center' }}>
            <View style={{ flexDirection: 'row' }}>
              {['Find', ' your'].map((word, i) => (
                <Animated.Text
                  key={word}
                  style={[
                    s.headline,
                    { fontSize: headline, opacity: a.words[i], transform: [{ translateY: spin(a.words[i], 18, 0) }] },
                  ]}
                >
                  {word}
                </Animated.Text>
              ))}
            </View>
            <Animated.Text
              style={[
                s.headline,
                {
                  fontSize: headline,
                  color: C.blueLight,
                  opacity: a.words[2],
                  transform: [{ translateY: spin(a.words[2], 18, 0) }],
                },
              ]}
            >
              dream job
            </Animated.Text>
          </View>

          <Animated.Text
            style={[
              s.tagline,
              { fontSize: tagline, opacity: a.tagline, transform: [{ translateY: spin(a.tagline, 8, 0) }] },
            ]}
          >
            Apply. Get noticed. Get hired.
          </Animated.Text>
        </View>

        {/* Stage tracker */}
        <Animated.View
          style={[
            s.tracker,
            { width: trackW, bottom: height * 0.08 + 30 + insets.bottom, opacity: a.tracker },
          ]}
        >
          <View style={[s.line, { width: lineW }]}>
            <Animated.View style={{ width: a.track.interpolate({ inputRange: [0, 1], outputRange: [0, lineW] }), height: 4, overflow: 'hidden', flexDirection: 'row' }}>
              {STEPS.map((st) => (
                <View key={st.label} style={{ width: lineW / 3, height: 4, backgroundColor: st.color }} />
              ))}
            </Animated.View>
          </View>
          <View style={s.nodes}>
            {STEPS.map((st, i) => (
              <View key={st.label} style={s.node}>
                {i === 2 && (
                  <Animated.View
                    style={[
                      s.nodeFill,
                      {
                        backgroundColor: 'transparent',
                        borderWidth: 2,
                        borderColor: st.color,
                        opacity: spin(a.ping, 0.9, 0),
                        transform: [{ scale: spin(a.ping, 1, 2.6) }],
                      },
                    ]}
                  />
                )}
                <Animated.View style={[s.nodeFill, { backgroundColor: st.color, transform: [{ scale: a.nodes[i] }] }]}>
                  <MaterialIcons name="check" size={18} color={C.navy} />
                </Animated.View>
                <Text style={s.nodeLabel}>{st.label}</Text>
              </View>
            ))}
          </View>
        </Animated.View>
      </Animated.View>
    </View>
  );
};

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.navy },
  fill: { flex: 1 },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  centered: { position: 'absolute' },
  ripple: { borderWidth: 1.5, borderColor: C.blueSoft },
  dashedRing: { borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(147, 197, 253, 0.35)' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  logoTile: {
    position: 'absolute',
    backgroundColor: C.blue,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: C.blue,
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.5,
    shadowRadius: 30,
    elevation: 16,
  },
  sheen: { position: 'absolute', left: 0, top: -10, backgroundColor: 'rgba(255, 255, 255, 0.28)' },
  headline: { color: '#FFFFFF', fontWeight: '800', textAlign: 'center', lineHeight: undefined },
  tagline: { color: C.muted, fontWeight: '600', textAlign: 'center' },

  card: {
    position: 'absolute',
    top: 0,
    padding: 12,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardAvatar: { width: 28, height: 28, borderRadius: 9, backgroundColor: 'rgba(147, 197, 253, 0.35)' },
  cardBar: { height: 7, borderRadius: 4, backgroundColor: 'rgba(255, 255, 255, 0.35)' },
  cardChips: { flexDirection: 'row', gap: 6, marginTop: 10 },
  cardChip: { height: 14, borderRadius: 7, backgroundColor: 'rgba(255, 255, 255, 0.15)' },

  tracker: { position: 'absolute', alignSelf: 'center', height: 28 },
  line: { position: 'absolute', left: 14, top: 12, height: 4, borderRadius: 2, backgroundColor: C.navySoft, overflow: 'hidden' },
  nodes: { flexDirection: 'row', justifyContent: 'space-between' },
  node: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.navySoft, alignItems: 'center', justifyContent: 'center' },
  nodeFill: { ...StyleSheet.absoluteFillObject, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  nodeLabel: { position: 'absolute', top: 38, left: -26, width: 80, textAlign: 'center', fontSize: 12, fontWeight: '700', color: C.muted },
});

export default SplashScreen;