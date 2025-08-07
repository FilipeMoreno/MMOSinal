// BACKUP: Original HTML Audio implementation
// This file contains the original useRendererAudio hook for reference

import { useEffect, useRef } from 'react'

export const useRendererAudio = () => {
  const audioRef = useRef<HTMLAudioElement | null>(null)

  if (audioRef.current === null && typeof window !== 'undefined') {
    audioRef.current = new Audio()
  }

  useEffect(() => {
    const currentAudio = audioRef.current
    if (!currentAudio || !window.electronAPI?.audioEvents) return

    const handlePlay = (data: { filePath: string; volume: number; position: number }) => {
      console.log('🎵 Received robust play command:', data)
      try {
        currentAudio.pause()
        currentAudio.volume = data.volume
        const encodedPath = encodeURIComponent(data.filePath)
        const audioUrl = `mmosinal-audio://${encodedPath}`
        console.log("mmosinal-audio://", {encodedPath})
        
        console.log('Setting new source URL:', audioUrl)
        currentAudio.src = audioUrl
        
        const playPromise = () => {
          currentAudio.play().catch(e => console.error('❌ Playback error:', e))
        }

        const seekAndPlay = () => {
          if (data.position > 0 && Math.abs(currentAudio.currentTime - data.position) > 0.1) {
            console.log(`Seeking to ${data.position}s before playing.`)
            currentAudio.currentTime = data.position
            const onSeeked = () => {
              playPromise()
              currentAudio.removeEventListener('seeked', onSeeked)
            }
            currentAudio.addEventListener('seeked', onSeeked)
          } else {
            playPromise()
          }
        }
        
        if (currentAudio.readyState >= 1) {
           seekAndPlay()
        } else {
          const onLoadedMetadata = () => {
            seekAndPlay()
            currentAudio.removeEventListener('loadedmetadata', onLoadedMetadata)
          }
          currentAudio.addEventListener('loadedmetadata', onLoadedMetadata)
        }

        currentAudio.load()

      } catch (error) {
        console.error('💥 Error in handlePlay:', error)
      }
    }
    
    const handlePreload = (data: { filePath: string; volume: number; position: number }) => {
        console.log('🎵 Received preload command:', data)
        try {
            currentAudio.pause();
            currentAudio.volume = data.volume;
            const encodedPath = encodeURIComponent(data.filePath);
            const audioUrl = `mmosinal-audio://${encodedPath}`;
            currentAudio.src = audioUrl;

            const onLoadedMetadata = () => {
                console.log(`Preload: Setting position to ${data.position}s`);
                currentAudio.currentTime = data.position;
                if (window.electronAPI?.audio?.updatePosition) {
                    window.electronAPI.audio.updatePosition(data.position, currentAudio.duration || 0);
                }
                currentAudio.removeEventListener('loadedmetadata', onLoadedMetadata);
            };
            currentAudio.addEventListener('loadedmetadata', onLoadedMetadata);

            currentAudio.load();
        } catch(e) {
            console.error('💥 Error in handlePreload:', e);
        }
    }

    const handlePause = () => { if (currentAudio) currentAudio.pause() }
    const handleResume = () => { if (currentAudio) currentAudio.play().catch(e => console.error('❌ Error resuming:', e)) }
    const handleStop = () => {
      if (currentAudio) {
        currentAudio.pause()
        currentAudio.removeAttribute('src')
        currentAudio.load()
        currentAudio.currentTime = 0
        if (window.electronAPI?.audio?.updatePosition) {
          window.electronAPI.audio.updatePosition(0, currentAudio.duration || 0)
        }
      }
    }
    const handleVolume = (volume: number) => { if (currentAudio) currentAudio.volume = volume }
    const handleSeek = (position: number) => { if (currentAudio) currentAudio.currentTime = position }

    currentAudio.ontimeupdate = () => {
      if (window.electronAPI?.audio?.updatePosition) {
        window.electronAPI.audio.updatePosition(currentAudio.currentTime, currentAudio.duration || 0)
      }
    }
    currentAudio.onerror = (e) => console.error('❌ Audio Element Error:', e)
    currentAudio.onended = () => {
        console.log('🏁 Audio playback finished.')
        if (window.electronAPI?.audio?.onSongEnded) {
            window.electronAPI.audio.onSongEnded();
        }
    }

    const removePlay = window.electronAPI.audioEvents.onPlay(handlePlay)
    const removePreload = window.electronAPI.audioEvents.onPreload(handlePreload)
    const removePause = window.electronAPI.audioEvents.onPause(handlePause)
    const removeResume = window.electronAPI.audioEvents.onResume(handleResume)
    const removeStop = window.electronAPI.audioEvents.onStop(handleStop)
    const removeVolume = window.electronAPI.audioEvents.onVolume(handleVolume)
    const removeSeek = window.electronAPI.audioEvents.onSeek ? window.electronAPI.audioEvents.onSeek(handleSeek) : () => {}

    return () => {
      removePlay(); removePreload(); removePause(); removeResume(); removeStop(); removeVolume(); removeSeek()
    }
  }, [])

  return null
}