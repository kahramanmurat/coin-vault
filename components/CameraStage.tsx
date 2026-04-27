import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Image,
  Platform,
} from 'react-native';
import {
  CameraView,
  useCameraPermissions,
  type CameraType,
} from 'expo-camera';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import Svg, {
  Defs,
  RadialGradient,
  Stop,
  Rect,
  Circle,
  Line,
  G,
} from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing } from '@/constants/theme';

export type CapturedImage = {
  base64: string;
  uri: string;
  mediaType: string;
};

export type CameraStageHandle = {
  capture: () => Promise<CapturedImage | null>;
  pickFromLibrary: () => Promise<CapturedImage | null>;
  reset: () => void;
};

type Props = {
  size: number;
  busy?: boolean;
  busyLabel?: string;
  capturedUri?: string | null;
  status?: 'idle' | 'identifying' | 'pricing' | 'done' | 'error';
};

function ViewfinderOverlay({ size }: { size: number }) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.36;
  const corner = 28;
  return (
    <Svg width={size} height={size} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="hole-glow" cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0%" stopColor={colors.gold} stopOpacity={0.18} />
          <Stop offset="60%" stopColor={colors.gold} stopOpacity={0.04} />
          <Stop offset="100%" stopColor={colors.gold} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={cx} cy={cy} r={r * 1.6} fill="url(#hole-glow)" />
      <Circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke={colors.gold}
        strokeOpacity={0.65}
        strokeWidth={1.5}
        strokeDasharray="4 6"
      />
      <Circle
        cx={cx}
        cy={cy}
        r={r - 14}
        fill="none"
        stroke={colors.gold}
        strokeOpacity={0.18}
        strokeWidth={1}
      />
      <G stroke={colors.gold} strokeWidth={2.5} strokeLinecap="round">
        <Line x1={cx - r} y1={cy - r} x2={cx - r + corner} y2={cy - r} />
        <Line x1={cx - r} y1={cy - r} x2={cx - r} y2={cy - r + corner} />
        <Line x1={cx + r} y1={cy - r} x2={cx + r - corner} y2={cy - r} />
        <Line x1={cx + r} y1={cy - r} x2={cx + r} y2={cy - r + corner} />
        <Line x1={cx - r} y1={cy + r} x2={cx - r + corner} y2={cy + r} />
        <Line x1={cx - r} y1={cy + r} x2={cx - r} y2={cy + r - corner} />
        <Line x1={cx + r} y1={cy + r} x2={cx + r - corner} y2={cy + r} />
        <Line x1={cx + r} y1={cy + r} x2={cx + r} y2={cy + r - corner} />
      </G>
    </Svg>
  );
}

function StaticPlaceholder({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="vault-bg" cx="50%" cy="48%" rx="80%" ry="80%">
          <Stop offset="0%" stopColor="#1A1A24" stopOpacity={1} />
          <Stop offset="100%" stopColor="#06060A" stopOpacity={1} />
        </RadialGradient>
      </Defs>
      <Rect x={0} y={0} width={size} height={size} fill="url(#vault-bg)" />
    </Svg>
  );
}

async function cropCenterSquare(uri: string, base64Hint?: string) {
  if (Platform.OS === 'web') {
    return { base64: base64Hint ?? '', uri, mediaType: 'image/jpeg' };
  }
  try {
    const ctx = await ImageManipulator.manipulateAsync(
      uri,
      [],
      { compress: 0, format: ImageManipulator.SaveFormat.JPEG },
    );
    const w = ctx.width;
    const h = ctx.height;
    const side = Math.min(w, h);
    const ox = Math.round((w - side) / 2);
    const oy = Math.round((h - side) / 2);
    const cropped = await ImageManipulator.manipulateAsync(
      uri,
      [
        { crop: { originX: ox, originY: oy, width: side, height: side } },
        { resize: { width: 1024 } },
      ],
      {
        compress: 0.7,
        format: ImageManipulator.SaveFormat.JPEG,
        base64: true,
      },
    );
    return {
      base64: cropped.base64 ?? '',
      uri: cropped.uri,
      mediaType: 'image/jpeg',
    };
  } catch {
    return { base64: base64Hint ?? '', uri, mediaType: 'image/jpeg' };
  }
}

export const CameraStage = forwardRef<CameraStageHandle, Props>(function CameraStage(
  { size, busy, busyLabel, capturedUri, status },
  ref,
) {
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [facing] = useState<CameraType>('back');
  const isWeb = Platform.OS === 'web';

  const reset = () => {};

  const capture = async (): Promise<CapturedImage | null> => {
    if (isWeb) {
      return pickFromLibrary();
    }
    if (!permission?.granted) {
      const r = await requestPermission();
      if (!r.granted) return null;
    }
    const cam = cameraRef.current;
    if (!cam) return null;
    const photo = await cam.takePictureAsync({
      quality: 0.7,
      base64: false,
      skipProcessing: false,
    });
    if (!photo?.uri) return null;
    return cropCenterSquare(photo.uri);
  };

  const pickFromLibrary = async (): Promise<CapturedImage | null> => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return null;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      base64: true,
      quality: 0.7,
      allowsEditing: false,
    });
    if (res.canceled || !res.assets?.[0]) return null;
    const a = res.assets[0];
    if (Platform.OS === 'web') {
      return {
        base64: a.base64 ?? '',
        uri: a.uri,
        mediaType: a.mimeType ?? 'image/jpeg',
      };
    }
    return cropCenterSquare(a.uri, a.base64 ?? undefined);
  };

  useImperativeHandle(ref, () => ({ capture, pickFromLibrary, reset }), [
    permission,
  ]);

  const showCamera = !isWeb && !capturedUri && permission?.granted;
  const stageBadge =
    status === 'identifying'
      ? 'IDENTIFYING…'
      : status === 'pricing'
        ? 'PRICING…'
        : status === 'done'
          ? 'IDENTIFIED'
          : status === 'error'
            ? 'ERROR'
            : isWeb
              ? 'WEB MODE'
              : permission?.granted
                ? 'LIVE PREVIEW'
                : 'CAMERA OFF';

  return (
    <View
      style={[
        styles.stage,
        { width: size, height: size },
      ]}
    >
      {capturedUri ? (
        <Image
          source={{ uri: capturedUri }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      ) : showCamera ? (
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing={facing}
        />
      ) : (
        <StaticPlaceholder size={size} />
      )}

      <ViewfinderOverlay size={size} />

      <View style={styles.targetBadge}>
        <View
          style={[
            styles.pulseDot,
            (status === 'identifying' || status === 'pricing') && {
              backgroundColor: '#FF9F40',
            },
            status === 'error' && { backgroundColor: colors.danger },
          ]}
        />
        <Text style={styles.targetText}>{stageBadge}</Text>
      </View>

      {!isWeb && !permission?.granted && !capturedUri ? (
        <View style={styles.permWrap}>
          <Ionicons name="lock-closed-outline" size={28} color={colors.gold} />
          <Text style={styles.permText}>
            Enable camera to scan coins live.
          </Text>
          <Pressable style={styles.permBtn} onPress={requestPermission}>
            <Text style={styles.permBtnText}>Allow Camera</Text>
          </Pressable>
        </View>
      ) : null}

      {busy ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator color={colors.gold} size="large" />
          <Text style={styles.loadingText}>{busyLabel ?? 'Working…'}</Text>
        </View>
      ) : null}

      <View style={styles.bottomMeta}>
        <Text style={styles.metaSm}>CLAUDE VISION · CENTER-CROP</Text>
        <Text style={styles.metaSm}>JPEG · Q70</Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  stage: {
    borderRadius: radii.xl,
    overflow: 'hidden',
    backgroundColor: '#06060A',
    borderWidth: 1,
    borderColor: colors.border,
    position: 'relative',
  },
  targetBadge: {
    position: 'absolute',
    top: 16,
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: 'rgba(10,10,15,0.7)',
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.gold,
  },
  targetText: {
    color: colors.gold,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: 'rgba(6,6,10,0.55)',
  },
  loadingText: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  bottomMeta: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaSm: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1.2,
  },
  permWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 32,
  },
  permText: {
    color: colors.textSecondary,
    textAlign: 'center',
    fontSize: 14,
  },
  permBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.gold,
  },
  permBtnText: {
    color: colors.bg,
    fontWeight: '700',
    fontSize: 13,
    letterSpacing: 0.4,
  },
});
