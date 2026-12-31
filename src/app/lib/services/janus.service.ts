import { ElementRef, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class JanusService {
  // @ts-ignore
  Janus = require('janus-gateway-js');
  janusPath = environment.janusUrl;
  janusClient: any; // Holds the Janus Client object, used to generate connections
  streaming: any; // Streaming object
  videoElement: ElementRef<HTMLVideoElement> | undefined; // DOM element to retain the stream
  connection: any; // Holds the connection to Janus
  videoStopped: boolean; // Used to maintain status of a video stream. You may want to change to an array if you want to have multiple streams
  currentWatch: number | null; // Current streaming being watched
  private initialization: Promise<void>;
  private closing: Promise<void>;

  constructor() {
    this.janusClient = new this.Janus.Client(this.janusPath, {
      debug: 'all',
      keepalive: 'true',
      pc: {
        config: {
          iceServers: [{
            username: environment.coturnUser,
            credential: environment.coturnPass,
            urls: [environment.coturnUrl],
          }]
        },
      },
    });
  }

  // Helper methods to attach/reattach a stream to a video element (previously part of adapter.js)
  attachMediaStream(element: HTMLVideoElement, stream: any) {
    try {
      element.srcObject = stream;

    } catch (e) {
      try {
        element.src = URL.createObjectURL(stream);
      } catch (e) {
        console.log('Janus:error: Error attaching stream to element', e);
      }
    }
  }

  // creates a Janus session
  createConnection(videoViewer: ElementRef<HTMLVideoElement>): Promise<void> {
    this.videoElement = videoViewer;
    if (!this.initialization) {
      this.initialization = Promise.resolve(this.janusClient.createConnection()).then((connection: any) => {
        this.connection = connection;
        console.log('New connection', this.connection);
        return connection.createSession();
      }).then((session: any) => {
        return session.attachPlugin('janus.plugin.streaming');
      }).then((streaming: any) => {
        this.streaming = streaming;
        console.log('Streaming plugin', this.streaming);
        this.streaming.on('pc:track:remote', (event: any) => {
          console.log('Remote event', event);
          const pc = event.target;
          if (pc) {
            pc.iceconnectionstatechange = (e: any) => {
              console.log('iceconnectionstatechange', e);
              if (pc.iceConnectionState === 'failed') {
                pc.restartIce();
              }
            };
          }
          if (this.videoElement && this.videoElement.nativeElement) {
            const vid = this.videoElement.nativeElement;
            console.log('Attach Video');
            this.attachMediaStream(vid, event.streams[0]);
          }
        });
        // ACK from Janus after stream is stopped
        this.streaming.on('message', (event: any) => {
          if (!this.videoStopped && event._plainMessage.janus === 'hangup') {
            console.log('Hangup Event', event._plainMessage.janus);
            this.videoStopped = true;
          }
        });
        this.streaming.on('detach', () => {
          this.videoStopped = true;
        });
      });
    }
    return this.initialization;
  }

  watchJanusStream(streamID: number): Promise<void> {
    return Promise.resolve(this.streaming.watch(streamID)).then(() => {
      this.currentWatch = streamID;
    });
  }

  closeConnection(): Promise<void> {
    this.videoElement = undefined;
    if (!this.closing) {
      this.closing = (this.initialization || Promise.resolve())
        .catch(() => undefined)
        .then(() => this.connection ? this.connection.close() : undefined);
    }
    return this.closing;
  }
}
