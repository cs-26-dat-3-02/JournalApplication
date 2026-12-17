import { useEffect, useRef, useState } from "react";
import { Image, type ImageProps, View } from "react-native";
import { getCachedFileUri, resolveFileUri } from "../api/http";

/**
 * Drop-in replacement for React Native's `Image` that can display
 * session-authenticated `/api/files/...` URLs on native platforms.
 *
 * Why this exists:
 * - Backend `/api/files/**` endpoints require the `JSESSIONID` session cookie.
 * - On web, `<img>` shares cookies with `fetch`, so the URL works directly.
 * - On Android/iOS, React Native's native image loader does not share cookies
 *   with Expo's `fetch`, so direct URLs get 401 Unauthorized and render blank.
 * - `AuthImage` downloads backend file URLs via the authenticated `fetch`
 *   client, caches them under `Paths.cache`, and hands `<Image>` the local
 *   `file://` URI. Local assets (`require(...)`) and web URLs pass straight
 *   through untouched.
 */
export default function AuthImage({ source, onError, ...rest }: ImageProps) {
	const uriSource =
		typeof source === "object" &&
		source !== null &&
		!Array.isArray(source) &&
		"uri" in source &&
		typeof source.uri === "string"
			? source
			: null;
	const remoteUri = uriSource?.uri ?? null;

	const cachedUri = remoteUri ? getCachedFileUri(remoteUri) : null;
	const [resolved, setResolved] = useState<{
		forUrl: string;
		localUri: string;
	} | null>(null);
	const onErrorRef = useRef(onError);
	onErrorRef.current = onError;

	useEffect(() => {
		if (!remoteUri || cachedUri) return;
		let cancelled = false;
		resolveFileUri(remoteUri)
			.then((localUri) => {
				if (!cancelled) {
					setResolved({ forUrl: remoteUri, localUri });
				}
			})
			.catch((err) => {
				if (!cancelled && onErrorRef.current) {
					onErrorRef.current({
						nativeEvent: {
							error: err instanceof Error ? err.message : String(err),
						},
					} as never);
				}
			});
		return () => {
			cancelled = true;
		};
	}, [remoteUri, cachedUri]);

	if (!uriSource || !remoteUri) {
		return <Image source={source} onError={onError} {...rest} />;
	}

	const effectiveUri =
		cachedUri ??
		(resolved && resolved.forUrl === remoteUri ? resolved.localUri : null);

	if (!effectiveUri) {
		return <View style={rest.style} />;
	}

	return (
		<Image
			{...rest}
			onError={onError}
			source={{
				...uriSource,
				uri: effectiveUri,
			}}
		/>
	);
}
