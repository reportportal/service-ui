/*
 * Copyright 2026 EPAM Systems
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { useRef, useState } from 'react';
import { useIntl } from 'react-intl';
import { attachmentsGalleryMessages as messages } from './messages';
import styles from './attachmentsGallerySlider.scss';

const clock = (seconds: number) =>
  [Math.floor(seconds / 60), Math.floor(seconds % 60)]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');

interface VideoPlayerProps {
  src: string;
  name: string;
  onError: () => void;
}

export const VideoPlayer = ({ src, name, onError }: VideoPlayerProps) => {
  const { formatMessage: t } = useIntl();
  const container = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [native, setNative] = useState(false);

  const toggle = () => {
    const player = video.current;
    if (!player) return;
    if (player.paused) {
      player.play().catch(() => setNative(true));
    } else {
      player.pause();
    }
  };

  return (
    <div ref={container} className={styles.player}>
      <div className={styles.screen}>
        <video
          ref={video}
          muted
          playsInline
          controls={native}
          src={src}
          aria-label={name}
          onError={onError}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onDurationChange={({ currentTarget }) =>
            setDuration(Number.isFinite(currentTarget.duration) ? currentTarget.duration : 0)
          }
          onTimeUpdate={({ currentTarget }) => setTime(currentTarget.currentTime)}
        />
        {!native && (
          <button
            type="button"
            className={playing ? styles.pauseOverlay : styles.playOverlay}
            aria-label={t(playing ? messages.pause : messages.play)}
            onClick={toggle}
          />
        )}
      </div>
      {!native && (
        <div className={styles.controls}>
          <button
            type="button"
            className={playing ? styles.pause : styles.play}
            aria-label={t(playing ? messages.pause : messages.play)}
            onClick={toggle}
          />
          <span>{clock(time)}</span>
          <input
            type="range"
            min={0}
            max={duration}
            step={0.1}
            value={time}
            disabled={!duration}
            aria-label={t(messages.seek)}
            aria-valuetext={clock(time)}
            onChange={(event) => {
              if (video.current) video.current.currentTime = event.target.valueAsNumber;
            }}
          />
          <span>{duration ? clock(duration) : '--:--'}</span>
          {document.fullscreenEnabled && (
            <button
              type="button"
              className={styles.fullscreen}
              aria-label={t(messages.fullscreen)}
              onClick={() => {
                const player = container.current;
                if (!player) return;
                const change = document.fullscreenElement
                  ? document.exitFullscreen()
                  : player.requestFullscreen();
                change.catch(() => setNative(true));
              }}
            />
          )}
        </div>
      )}
    </div>
  );
};
