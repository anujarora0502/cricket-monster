import React from "react";
import {Composition, Still} from "remotion";
import {DURATION, FPS, SIZE} from "./scene";
import {SigninShot} from "./SigninShot";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="SigninShot"
        component={SigninShot}
        durationInFrames={DURATION}
        fps={FPS}
        width={SIZE}
        height={SIZE}
      />
      <Still id="SigninPoster" component={SigninShot} width={SIZE} height={SIZE} />
    </>
  );
};
