import 'react';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'movi-player': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          src?: string;
          poster?: string;
          controls?: boolean;
          autoplay?: boolean;
          muted?: boolean;
          loop?: boolean;
          crossorigin?: string;
          preload?: string;
          theme?: 'dark' | 'light';
          themecolor?: string;
          playsinline?: boolean | '';
          sw?: boolean | 'auto';
          engine?: string;
          objectfit?: 'contain' | 'cover' | 'fill' | 'control';
        },
        HTMLElement
      >;
    }
  }
}
