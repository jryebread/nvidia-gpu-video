import {Config} from '@remotion/cli/config';
Config.setChromiumOpenGlRenderer('angle'); // the graphics card, through ANGLE
Config.setConcurrency(1);
Config.setVideoImageFormat('jpeg'); Config.setJpegQuality(97);
