package com.smartfit.aiservice.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartfit.aiservice.model.ActivityEvent;
import com.smartfit.aiservice.model.Recommendation;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ActivityAiServiceTest {

    @Mock
    private GeminiService geminiService;

    @Test
    void parsesStructuredGeminiJsonResponse() throws Exception {
        ActivityAiService service = new ActivityAiService(geminiService, new ObjectMapper());

        when(geminiService.isConfigured()).thenReturn(true);
        when(geminiService.getRecommendations(anyString())).thenReturn("""
                {
                  "candidates": [
                    {
                      "content": {
                        "parts": [
                          {
                            "text": "```json\\n{\\n  \\"analysis\\": { \\"overall\\": \\"Strong incline treadmill session.\\" },\\n  \\"improvements\\": [\\"For more muscle: increase incline to 7%\\", \\"For fat burn: lower incline to 2% and boost speed\\"],\\n  \\"suggestions\\": [\\"Add 10-min cooldown walk\\"],\\n  \\"safety\\": [\\"Avoid holding handrails\\"],\\n  \\"diet\\": [\\"30g protein and 600ml water post-run\\"]\\n}\\n```"
                          }
                        ]
                      }
                    }
                  ]
                }
                """);

        ActivityEvent event = new ActivityEvent();
        event.setId("act-55");
        event.setUserId("user-9");
        event.setType("TREADMILL");
        event.setDuration(40);
        event.setCaloriesBurned(380);
        event.setAdditionalMetrics(Map.of("incline", 5, "speed", 7.5));

        Recommendation rec = service.generateRecommendation(event);
        assertEquals("act-55", rec.getActivityId());
        assertEquals("GEMINI_API", rec.getSource());
        assertEquals("Strong incline treadmill session.", rec.getRecommendation());
        assertEquals(2, rec.getImprovements().size());
        assertEquals(1, rec.getDiet().size());
        assertEquals(1, rec.getSafety().size());
    }
}
