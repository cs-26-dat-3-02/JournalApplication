import React from 'react'
import { ColorValue } from 'react-native'
import Svg, { Path, Rect } from 'react-native-svg'

function CreateSvg(iwidth: number, iheight: number, ipath: React.JSX.Element[], color: ColorValue) {

  return (
    <Svg width={iwidth} height={iheight} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden={true}>
      {ipath.map((element, index) =>
        React.cloneElement(element, { key: index })
      )} </Svg>);

}

export const iconsSvgs = {
  editPenIcon: (color: ColorValue = "#000") => { return CreateSvg(20, 20, [<Path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />], color); },
  caveIcon: (color: ColorValue = "#000") => { return CreateSvg(16, 16, [<Path d="M12 3 2 20h20z" />, <Path d="M12 10v4M12 17h.01" />], color); },
  diagIcon: (color: ColorValue = "#000") => { return CreateSvg(16, 16, [<Path d="M6 2c0 6 12 4 12 10S6 16 6 22M18 2c0 6-12 4-12 10s12 4 12 10M8 5h8M7 12h10M8 19h8" />], color); },
  medicationIcon: (color: ColorValue = "#000") => { return CreateSvg(16, 16, [<Path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7z" />, <Path d="m8.5 8.5 7 7" />], color); },
  flagIcon: (color: ColorValue = "#000") => { return CreateSvg(12, 12, [<Path d="M5 21V4h12l-2.5 4L17 12H5" />], color); },
  calenderIcon: (color: ColorValue = "#000") => { return CreateSvg(16, 16, [<Rect x={3} y={5} width={18} height={16} rx={2} />, <Path d="M3 10h18M8 3v4M16 3v4" />], color); },
  shieldIcon: (color: ColorValue = "#000") => { return CreateSvg(16, 16, [<Path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />, <Path d="m9 12 2 2 4-4" />], color); },
  plusIcon: (color: ColorValue = "#000") => { return CreateSvg(16, 16, [<Path d="M12 5v14M5 12h14" />], color); }
}