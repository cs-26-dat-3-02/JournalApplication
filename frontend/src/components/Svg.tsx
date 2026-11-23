import React from 'react'
import { ColorValue } from 'react-native'
import Svg, { Circle, Path, Rect } from 'react-native-svg'
import { colors } from "../../styles"

// --------------------------------------------------------------------------
// Types
// -------------------------------------------------------------------------


interface SvgProps {
  width?: number, height?: number, color?: ColorValue
}

// --------------------------------------------------------------------------
// Config
// --------------------------------------------------------------------------

let DEFAULTCOLOR: ColorValue = colors.surfaceDark;

// --------------------------------------------------------------------------
// Components
// --------------------------------------------------------------------------


export function CloseCrossSvg({ width = 22, height = 22, color = DEFAULTCOLOR }: SvgProps) {
  return (
    <CreateSvg width={width} height={height} color={color}>
      <Path d="M6 6l12 12M18 6 6 18" />
    </CreateSvg>
  );
}

export function NoFindingsSvg({ width = 20, height = 20, color = DEFAULTCOLOR }: SvgProps) {
  return (
    <CreateSvg width={width} height={height} color={color}>
    <Circle cx="12" cy="12" r="8.5"></Circle>
      <Path d="M12 3.5c1 5 2.5 9.5 7.6 12.3" />
    </CreateSvg>
  );
}

export function PenSvg({ width = 20, height = 20, color = DEFAULTCOLOR }: SvgProps) {
  return (
    <CreateSvg width={width} height={height} color={color}>
      <Path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
    </CreateSvg>
  );
}

export function LockSvg({ width = 20, height = 20, color = DEFAULTCOLOR }: SvgProps) {
  return (
    <CreateSvg width={width} height={height} color={color}>
      <Rect x={4} y={11} width={16} height={10} rx={2} />
      <Path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </CreateSvg>
  );
}

export function PhoneSvg({ width = 20, height = 20, color = DEFAULTCOLOR }: SvgProps) {
  return (
    <CreateSvg width={width} height={height} color={color}>
      <Rect x={5} y={2} width={14} height={20} rx={2} />
      <Path d="M11 18h2" />
    </CreateSvg>
  );
}

export function InfoSvg({ width = 20, height = 20, color = DEFAULTCOLOR }: SvgProps) {
  return (
    <CreateSvg width={width} height={height} color={color}>
      <Circle cx={12} cy={12} r={9}/>
      <Path d="M12 11v5M12 8h.01" />
    </CreateSvg>
  );
}

export function DownloadSvg({ width = 20, height = 20, color = DEFAULTCOLOR }: SvgProps) {
  return (
    <CreateSvg width={width} height={height} color={color}>
      <Path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
    </CreateSvg>
  );
}

export function ChevronRightSvg({ width = 20, height = 20, color = DEFAULTCOLOR }: SvgProps) {
  return (
    <CreateSvg width={width} height={height} color={color}>
      <Path d="m9 6 6 6-6 6" />
    </CreateSvg>
  );
}

export function LayersSvg({ width = 20, height = 20, color = DEFAULTCOLOR }: SvgProps) {
  return (
    <CreateSvg width={width} height={height} color={color}>
      <Path d="M12 3 2 8l10 5 10-5z" />
      <Path d="m2 13 10 5 10-5" />
      <Path d="m2 18 10 5 10-5" />
    </CreateSvg>
  );
}

export function BinSvg({ width = 20, height = 20, color = DEFAULTCOLOR }: SvgProps) {
  return (
    <CreateSvg width={width} height={height} color={color}>
      <Path d="M4 7h16M10 11v6M14 11v6M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13M9 7V4h6v3" />
    </CreateSvg>
  );
}

export function DocumentSvg({ width = 20, height = 20, color = DEFAULTCOLOR }: SvgProps) {
  return (
    <CreateSvg width={width} height={height} color={color}>
      <Path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5M9 13h6M9 17h6" />
    </CreateSvg>
  );
}

export function CheckSvg({ width = 20, height = 20, color = DEFAULTCOLOR }: SvgProps) {
  return (
    <CreateSvg width={width} height={height} color={color}>
      <Path d="M5 12.5l4.5 4.5L19 7" />
    </CreateSvg>
  );
}

export function ArrowLeftSvg({ width = 18, height = 18, color = DEFAULTCOLOR }: SvgProps) {
  return (
    <CreateSvg width={width} height={height} color={color}>
      <Path d="M19 12H5M11 6l-6 6 6 6" />
    </CreateSvg>);
}

export function CaveSvg({ width = 16, height = 16, color = DEFAULTCOLOR }: SvgProps) {
  return (
    <CreateSvg width={width} height={height} color={color}>
      <Path d="M12 3 2 20h20z" />
      <Path d="M12 10v4M12 17h.01" />
    </CreateSvg>);
}

export function DiagnosisSvg({ width = 16, height = 16, color = DEFAULTCOLOR }: SvgProps) {
  return (
    <CreateSvg width={width} height={height} color={color}>
      <Path d="M6 2c0 6 12 4 12 10S6 16 6 22M18 2c0 6-12 4-12 10s12 4 12 10M8 5h8M7 12h10M8 19h8" />
    </CreateSvg>
  );
}

export function MedicationSvg({ width = 16, height = 16, color = DEFAULTCOLOR }: SvgProps) {
  return (
    <CreateSvg width={width} height={height} color={color}>
      <Path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7z" />
      <Path d="m8.5 8.5 7 7" />
    </CreateSvg>
  );
}

export function CalenderSvg({ width = 16, height = 16, color = DEFAULTCOLOR }: SvgProps) {
  return (
    <CreateSvg width={width} height={height} color={color}>
      <Rect x={3} y={5} width={18} height={16} rx={2} />
      <Path d="M3 10h18M8 3v4M16 3v4" />
    </CreateSvg>
  );
}

export function ShieldSvg({ width = 16, height = 16, color = DEFAULTCOLOR }: SvgProps) {
  return (
    <CreateSvg width={width} height={height} color={color}>
      <Path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
      <Path d="m9 12 2 2 4-4" />
    </CreateSvg>
  );
}

export function PlusSvg({ width = 16, height = 16, color = DEFAULTCOLOR }: SvgProps) {
  return (
    <CreateSvg width={width} height={height} color={color}>
      <Path d="M12 5v14M5 12h14" />
    </CreateSvg>
  );
}

export function FlagSvg({ width = 12, height = 12, color = DEFAULTCOLOR }: SvgProps) {
  return (
    <CreateSvg width={width} height={height} color={color}>
      <Path d="M5 21V4h12l-2.5 4L17 12H5" />
    </CreateSvg>
  );
}

// --------------------------------------------------------------------------
// Helper
// --------------------------------------------------------------------------

function CreateSvg({ width, height, color, children }: { width: number, height: number, color: ColorValue, children: React.ReactNode }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden={true}>
      {children} </Svg>);
}