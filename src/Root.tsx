import React from 'react';
import {Composition} from 'remotion';
import {Film, type FilmProps} from './Film';
import {END} from './shots/desk';
export const FPS = 24;
const defaults: FilmProps = {samples: 8, captions: true, audio: true};
export const Root: React.FC = () => <Composition id="Film" component={Film} durationInFrames={Math.round(END * FPS)} fps={FPS} width={1080} height={1920} defaultProps={defaults} />;
