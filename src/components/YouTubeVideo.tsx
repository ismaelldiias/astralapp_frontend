
import React from "react";
import {
  View,
  Platform,
  StyleSheet,
} from "react-native";

import { WebView } from "react-native-webview";

type Props = {
  videoId: string;
  width: number;
  height: number;
};

export default function YoutubeVideo({
  videoId,
  width,
  height,
}: Props) {

  const videoUrl =
    `https://www.youtube-nocookie.com/embed/${videoId}?playsinline=1&controls=1&rel=0`;

  // WEB
  if (Platform.OS === "web") {
    return (
      <View
        style={[
          styles.container,
          { width, height },
        ]}
      >
        <iframe
          src={videoUrl}
          title="YouTube video player"
          width="100%"
          height="100%"
          style={{
            border: "none",
          }}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </View>
    );
  }

  // ANDROID / IOS
  return (
    <View
      style={[
        styles.container,
        { width, height },
      ]}
    >
      <WebView
        source={{
          uri: videoUrl,
        }}
        style={{
          flex: 1,
          backgroundColor: "#000",
        }}
        javaScriptEnabled
        domStorageEnabled
        allowsFullscreenVideo
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction
        scrollEnabled={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
    backgroundColor: "#000",
    borderRadius: 12,
  },
});
