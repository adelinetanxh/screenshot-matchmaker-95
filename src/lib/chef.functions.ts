import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getRecipe } from "./recipes";

export const askChef = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({
        recipeId: z.string(),
        step: z.number().int().min(0),
        question: z.string().trim().min(1).max(2000),
        history: z
          .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) }))
          .max(20),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const recipe = getRecipe(data.recipeId);
    if (!recipe || !recipe.steps[data.step]) throw new Error("Recipe or step not found.");
    const { generateResponse, GatewayError } = await import("@lovable.dev/ai-gateway");
    try {
      const result = await generateResponse({
        model: "openai/gpt-6.1-sol",
        instructions: `You are CookMate, a friendly, patient professional cooking instructor. Answer in English in 2–4 short beginner-friendly sentences. Explain techniques and safe food handling. Never claim to change the on-screen step or timer. Never advance without explicit user confirmation. Ask if the cook is ready after giving an instruction. Current recipe and step: ${JSON.stringify({ recipe, currentStep: data.step + 1 })}`,
        input: [...data.history, { role: "user", content: data.question }],
      });
      if (result.status !== "completed")
        return {
          answer: null,
          error: "Your chef could not finish this answer. Please try again when you’re ready.",
        };
      const answer = result.output
        .flatMap((item) =>
          item.type === "message"
            ? item.content.flatMap((part) => (part.type === "output_text" ? [part.text] : []))
            : [],
        )
        .join("\n");
      return answer
        ? { answer, error: null }
        : { answer: null, error: "Your chef did not return an answer. Please try again." };
    } catch (error) {
      if (error instanceof GatewayError)
        return {
          answer: null,
          error:
            error.code === "payment_required"
              ? "AI credits are unavailable. You can still follow every cooking step below."
              : error.code === "permission_denied"
                ? "AI assistance is not available under the current workspace settings."
                : "Your chef couldn’t connect. Your question is saved; try again when you’re ready.",
        };
      return {
        answer: null,
        error: "Something went wrong. You can continue cooking with the written instructions.",
      };
    }
  });
