package com.schemesathi.rag;

import java.util.List;

/** The outcome of one question: the text to show, its sources, and whether we really found an answer. */
public record RagResult(String text, List<SourceReference> sources, boolean answered) {

    static final String NOT_FOUND_TEXT =
            "I could not find this in the scheme documents I have. "
                    + "Please check the scheme's official website or ask at your nearest Common Service Centre (CSC).\n\n"
                    + "मुझे यह जानकारी मेरे पास मौजूद योजना दस्तावेज़ों में नहीं मिली। "
                    + "कृपया योजना की आधिकारिक वेबसाइट देखें या अपने नज़दीकी कॉमन सर्विस सेंटर (CSC) से पूछें।";

    public static RagResult notFound() {
        return new RagResult(NOT_FOUND_TEXT, List.of(), false);
    }
}
