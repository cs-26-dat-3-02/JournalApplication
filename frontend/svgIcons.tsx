import Svg, { Path } from 'react-native-svg';

function CreateSvg(iwidth: number, iheight: number, ipath: string[], color: string = "#000") {

  return (
    <Svg width={iwidth} height={iheight} viewBox="0 0 24 24" fill="none" stroke={`${color}`} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden={true}>
      {ipath.map((e, i) => {
        return (<Path key={i} d={`${e}`} />);
      })} </Svg>);



}
export const iconsSvgs = {
  editPenIcon: () => { return CreateSvg(20, 20, ["M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"]); },
  caveIcon: () => { return CreateSvg(16, 16, ["M12 3 2 20h20z", "M12 10v4M12 17h.01"]); },
  diagIcon: () => { return CreateSvg(16, 16, ["M6 2c0 6 12 4 12 10S6 16 6 22M18 2c0 6-12 4-12 10s12 4 12 10M8 5h8M7 12h10M8 19h8"]); },
  medicationIcon: () => { return CreateSvg(16, 16, ["m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7z", "m8.5 8.5 7 7"]); },
  flagIcon: () => { return CreateSvg(12, 12, ["M5 21V4h12l-2.5 4L17 12H5", "M12 10v4M12 17h.01"]); }

}