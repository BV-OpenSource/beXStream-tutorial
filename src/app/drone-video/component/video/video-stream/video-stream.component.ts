import {AfterViewInit, Component, ElementRef, Input, OnDestroy, ViewChild} from '@angular/core';
import {JanusService} from "../../../../lib/services/janus.service";

@Component({
  selector: 'app-video-stream',
  templateUrl: './video-stream.component.html',
  styleUrls: ['./video-stream.component.less'],
  providers: [JanusService]
})
export class VideoStreamComponent implements AfterViewInit, OnDestroy {

  constructor(private janusService: JanusService) {}

  @Input() mountPoint: number;
  @ViewChild('videostream', { static: false, read: ElementRef }) videoElement: ElementRef<HTMLVideoElement> | undefined;
  private destroyed = false;
  streamError = false;

  ngAfterViewInit(): void {
    if (this.videoElement) {
      this.janusService.createConnection(this.videoElement)
        .then(() => {
          if (!this.destroyed) {
            return this.janusService.watchJanusStream(this.mountPoint);
          }
        })
        .catch((error) => {
          console.error('Error starting video stream', error);
          if (!this.destroyed) {
            this.streamError = true;
          }
          this.closeConnection();
        });
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.closeConnection();
  }

  private closeConnection(): void {
    this.janusService.closeConnection().catch((error) => {
      console.error('Error closing video stream', error);
    });
  }

}
