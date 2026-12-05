package com.smartfit.aiservice.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartfit.aiservice.model.ActivityEvent;
import com.smartfit.aiservice.model.Recommendation;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class ActivityAiService {

    private static final Logger log = LoggerFactory.getLogger(ActivityAiService.class);

    private final GeminiService geminiService;
    private final ObjectMapper objectMapper;

    public ActivityAiService(GeminiService geminiService, ObjectMapper objectMapper) {
        this.geminiService = geminiService;
        this.objectMapper = objectMapper;
    }

    public Recommendation generateRecommendation(ActivityEvent activity) {
        if (!geminiService.isConfigured()) {
            log.info("Gemini API key not configured; generating local preview recommendation for activityId={}",
                    activity.getId());
            return buildFallbackRecommendation(activity, "LOCAL_COACH_ENGINE");
        }

        try {
            String prompt = createPromptForActivity(activity);
            String rawResponse = geminiService.getRecommendations(prompt);
            return processGeminiResponse(activity, rawResponse);
        } catch (Exception ex) {
            log.error("Failed to fetch or parse Gemini recommendation for activityId={}: {}",
                    activity.getId(), ex.getMessage());
            return buildFallbackRecommendation(activity, "FALLBACK_COACH_ENGINE");
        }
    }

    public String createPromptForActivity(ActivityEvent activity) {
        String metricsText = (activity.getAdditionalMetrics() != null && !activity.getAdditionalMetrics().isEmpty())
                ? activity.getAdditionalMetrics().toString()
                : "None provided";

        return String.format("""
                Analyze this fitness activity and provide detailed, actionable coaching recommendations in the EXACT JSON format below.
                Do not include markdown code fences or extra text outside the JSON object.

                Activity Details:
                - Activity Type: %s
                - Duration: %d minutes
                - Calories Burned: %d kcal
                - Additional Metrics: %s

                Coaching Instructions:
                - Tailor advice specifically to the activity type and metrics (for example, if treadmill slope/incline or speed is provided, give goal-specific adjustments such as increasing incline for muscle building or decreasing incline and increasing speed for fat burn).
                - Include clear improvements, next workout suggestions, precautions/safety guidelines, and post-workout diet/nutrition guidance.

                Required JSON format:
                {
                  "analysis": {
                    "overall": "Comprehensive 2-3 sentence summary of workout intensity, pacing, and effectiveness."
                  },
                  "improvements": [
                    "Specific improvement 1 (e.g., Muscle vs Fat Burn parameter adjustment)",
                    "Specific improvement 2"
                  ],
                  "suggestions": [
                    "Next workout suggestion 1",
                    "Next workout suggestion 2"
                  ],
                  "safety": [
                    "Precaution / safety guideline 1",
                    "Precaution / safety guideline 2"
                  ],
                  "diet": [
                    "Nutrition / hydration / recovery diet recommendation 1",
                    "Nutrition / hydration / recovery diet recommendation 2"
                  ]
                }
                """,
                activity.getType(),
                activity.getDuration() != null ? activity.getDuration() : 0,
                activity.getCaloriesBurned() != null ? activity.getCaloriesBurned() : 0,
                metricsText
        );
    }

    public Recommendation processGeminiResponse(ActivityEvent activity, String rawGeminiResponse) throws Exception {
        JsonNode rootNode = objectMapper.readTree(rawGeminiResponse);
        String textContent = rootNode.path("candidates")
                .path(0)
                .path("content")
                .path("parts")
                .path(0)
                .path("text")
                .asText("");

        String cleanedJson = stripCodeFences(textContent);
        JsonNode parsed = objectMapper.readTree(cleanedJson);

        String overall = parsed.path("analysis").path("overall").asText("");
        if (overall.isBlank()) {
            overall = parsed.path("overall").asText("Solid workout completed. Keep building consistency.");
        }

        List<String> improvements = readStringList(parsed.path("improvements"));
        List<String> suggestions = readStringList(parsed.path("suggestions"));
        List<String> safety = readStringList(parsed.path("safety"));
        List<String> diet = readStringList(parsed.path("diet"));

        Recommendation rec = new Recommendation();
        rec.setActivityId(activity.getId());
        rec.setUserId(activity.getUserId());
        rec.setActivityType(activity.getType());
        rec.setRecommendation(overall);
        rec.setImprovements(improvements);
        rec.setSuggestions(suggestions);
        rec.setSafety(safety);
        rec.setDiet(diet);
        rec.setSource("GEMINI_API");
        rec.setCreatedAt(Instant.now());
        return rec;
    }

    private Recommendation buildFallbackRecommendation(ActivityEvent activity, String source) {
        String type = activity.getType() != null ? activity.getType() : "WORKOUT";
        int duration = activity.getDuration() != null ? activity.getDuration() : 30;
        int calories = activity.getCaloriesBurned() != null ? activity.getCaloriesBurned() : 250;
        Map<String, Object> metrics = activity.getAdditionalMetrics();

        List<String> improvements = new ArrayList<>();
        if ("TREADMILL".equalsIgnoreCase(type) || (metrics != null && (metrics.containsKey("incline") || metrics.containsKey("slope")))) {
            Object incline = metrics != null ? metrics.getOrDefault("incline", metrics.get("slope")) : null;
            improvements.add(String.format(
                    "For more muscle activation (glutes & calves): increase treadmill incline above %s%% in 3-minute hill blocks.",
                    incline != null ? incline : "5"
            ));
            improvements.add("For higher fat burn: decrease incline to 1-2% and increase pace/speed into steady Zone 2-3 intervals.");
        } else if ("WEIGHT_TRAINING".equalsIgnoreCase(type)) {
            improvements.add("For hypertrophy: keep eccentric tempo controlled (2-3 seconds lowering) and aim for 1-2 reps in reserve.");
            improvements.add("For metabolic conditioning: shorten rest intervals to 45-60 seconds between accessory sets.");
        } else {
            improvements.add("Progressive overload: increase total session volume or intensity by 5-8% next week.");
            improvements.add("Incorporate 4-6 short cadence or pace pickups mid-session to boost aerobic ceiling.");
        }

        List<String> suggestions = List.of(
                String.format("Follow up this %d-minute %s session with active mobility or Zone 2 recovery tomorrow.", duration, type.toLowerCase().replace('_', ' ')),
                "Track heart-rate drift over the final 10 minutes to benchmark cardiovascular adaptation."
        );

        List<String> safety = List.of(
                "Perform a 5-minute dynamic warm-up before elevating load, speed, or incline.",
                "Maintain upright posture and avoid gripping side rails during steep incline work; stop immediately if sharp joint pain occurs."
        );

        List<String> diet = List.of(
                String.format("Rehydrate with 500-750 ml water plus electrolytes to offset the ~%d kcal effort.", calories),
                "Consume 25-35g lean protein with complex carbohydrates within 45-60 minutes post-workout for glycogen and muscle repair."
        );

        Recommendation rec = new Recommendation();
        rec.setActivityId(activity.getId());
        rec.setUserId(activity.getUserId());
        rec.setActivityType(type);
        rec.setRecommendation(String.format(
                "Completed a %d-minute %s session burning %d kcal (~%.1f kcal/min). Intensity sits in a productive conditioning zone with clear room to specialize toward strength or fat oxidation.",
                duration,
                type.toLowerCase().replace('_', ' '),
                calories,
                duration > 0 ? (double) calories / duration : 0.0
        ));
        rec.setImprovements(improvements);
        rec.setSuggestions(suggestions);
        rec.setSafety(safety);
        rec.setDiet(diet);
        rec.setSource(source);
        rec.setCreatedAt(Instant.now());
        return rec;
    }

    private String stripCodeFences(String text) {
        String trimmed = text.trim();
        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            if (firstNewline != -1) {
                trimmed = trimmed.substring(firstNewline + 1);
            }
            if (trimmed.endsWith("```")) {
                trimmed = trimmed.substring(0, trimmed.length() - 3);
            }
        }
        return trimmed.trim();
    }

    private List<String> readStringList(JsonNode arrayNode) {
        List<String> items = new ArrayList<>();
        if (arrayNode != null && arrayNode.isArray()) {
            for (JsonNode item : arrayNode) {
                String value = item.asText("").trim();
                if (!value.isEmpty()) {
                    items.add(value);
                }
            }
        }
        return items;
    }
}
