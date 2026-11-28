export interface TextParts {
	before: string;
	changed: string;
	after: string;
}

/**
 * Splits `current` into the unchanged start, the changed middle and the unchanged end
 * compared with `previous`, so the corrected part of a journal text can be highlighted.
 *
 * @param previous - The text before the correction.
 * @param current - The text after the correction.
 * @returns The three parts of `current`. Joined they give `current` again.
 */
export function splitChanged(previous: string, current: string): TextParts {
	let start = 0;
	while (
		start < previous.length &&
		start < current.length &&
		previous[start] === current[start]
	) {
		start++;
	}
	let end = 0;
	while (
		end < previous.length - start &&
		end < current.length - start &&
		previous[previous.length - 1 - end] === current[current.length - 1 - end]
	) {
		end++;
	}
	return {
		before: current.slice(0, start),
		changed: current.slice(start, current.length - end),
		after: current.slice(current.length - end),
	};
}
