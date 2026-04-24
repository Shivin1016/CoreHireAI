import re
import random

def run_chain(prompt, inputs, response_model):
    """
    Mock implementation of an AI chain runner.
    In a real app, this would call an LLM (OpenAI, Gemini, etc.)
    """
    resume = inputs.get("resume", "").lower()
    jd = inputs.get("jd", "").lower()

    # Simple keyword extraction (naive)
    jd_words = set(re.findall(r'\b\w{4,}\b', jd))
    resume_words = set(re.findall(r'\b\w{4,}\b', resume))
    
    matched = list(jd_words.intersection(resume_words))
    missing = list(jd_words.difference(resume_words))
    
    # Filter out common words for "keywords"
    stopwords = {'with', 'from', 'that', 'this', 'their', 'your', 'have', 'been', 'will', 'also', 'about', 'more', 'they', 'when', 'some', 'than'}
    matched = [w for w in matched if w not in stopwords][:10]
    missing = [w for w in missing if w not in stopwords][:10]

    # Calculate scores
    keyword_match_pct = min(100, int(len(matched) / (len(jd_words) or 1) * 200)) # Simple heuristic
    formatting_pct = random.randint(70, 95) # Mock formatting score
    relevance_pct = random.randint(60, 90) # Mock relevance score
    
    overall_score = round(keyword_match_pct * 0.40 + formatting_pct * 0.30 + relevance_pct * 0.30)
    
    if overall_score >= 75:
        score_label = "Strong match"
    elif overall_score >= 55:
        score_label = "Moderate match"
    else:
        score_label = "Weak match"
        
    summary = f"The candidate demonstrates {score_label.lower()} with key matches in {', '.join(matched[:3])}. " \
              f"Improving mention of {', '.join(missing[:2])} could enhance the score."

    # Construct response as an instance of response_model
    return response_model(
        overall_score=overall_score,
        keyword_match_pct=keyword_match_pct,
        formatting_pct=formatting_pct,
        relevance_pct=relevance_pct,
        matched_keywords=matched,
        missing_keywords=missing,
        score_label=score_label,
        summary=summary
    )
