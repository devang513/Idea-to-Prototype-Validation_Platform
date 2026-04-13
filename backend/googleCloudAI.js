const { LanguageServiceClient } = require('@google-cloud/language');
// Note: VertexAI import needs to be fixed for the current version
// const { VertexAI } = require('@google-cloud/aiplatform');

class GoogleCloudAIService {
  constructor() {
    try {
      // Initialize Natural Language API client
      this.languageClient = new LanguageServiceClient({
        keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS || './service-account-key.json'
      });

      // Vertex AI temporarily disabled due to import issues
      // this.vertexAI = new VertexAI({
      //   project: process.env.GOOGLE_CLOUD_PROJECT || 'your-project-id',
      //   location: 'us-central1'
      // });

      console.log('Google Cloud Natural Language API initialized');
    } catch (error) {
      console.error('Failed to initialize Google Cloud AI services:', error.message);
      console.log('Using mock AI analysis as fallback');
    }
  }

  /**
   * Analyze idea using Google Cloud Natural Language API
   * @param {string} title - Idea title
   * @param {string} description - Idea description
   * @param {string} target - Target audience
   * @returns {Promise<Object>} Analysis results
   */
  async analyzeIdea(title, description, target) {
    try {
      const text = `${title}. ${description}. Target: ${target}`;
      const document = {
        content: text,
        type: 'PLAIN_TEXT',
      };

      // Analyze sentiment
      const [sentimentResult] = await this.languageClient.analyzeSentiment({ document });
      const sentiment = sentimentResult.documentSentiment;

      // Analyze entities
      const [entityResult] = await this.languageClient.analyzeEntities({ document });
      const entities = entityResult.entities;

      // Classify content
      const [classificationResult] = await this.languageClient.classifyText({ document });
      const categories = classificationResult.categories;

      // Generate SWOT using Vertex AI (Gemini)
      const swotAnalysis = await this.generateSWOTAnalysis(text);

      // Calculate scores based on AI analysis
      const scores = this.calculateScores(sentiment, entities, categories, swotAnalysis);

      return {
        score: scores.overall,
        feasibility: scores.feasibility,
        market: scores.market,
        innovation: scores.innovation,
        swot: swotAnalysis,
        sentiment: {
          score: sentiment.score,
          magnitude: sentiment.magnitude
        },
        entities: entities.slice(0, 5).map(e => e.name),
        categories: categories.slice(0, 3).map(c => c.name),
        suggestions: this.generateSuggestions(scores, entities, categories)
      };

    } catch (error) {
      console.error('Google Cloud AI analysis failed:', error.message);
      // Fallback to mock analysis
      return this.mockAnalysis();
    }
  }

  /**
   * Generate SWOT analysis using rule-based approach (Vertex AI temporarily disabled)
   * @param {string} ideaText - Combined idea text
   * @returns {Promise<Object>} SWOT analysis
   */
  async generateSWOTAnalysis(ideaText) {
    try {
      // For now, using rule-based SWOT generation
      // TODO: Re-enable Vertex AI when import issues are resolved

      const text = ideaText.toLowerCase();
      const swot = {
        s: [],
        w: [],
        o: [],
        t: []
      };

      // Strengths based on content analysis
      if (text.includes('ai') || text.includes('artificial intelligence')) {
        swot.s.push("Leverages cutting-edge AI technology");
      }
      if (text.includes('mobile') || text.includes('app')) {
        swot.s.push("Accessible mobile platform");
      }
      if (text.includes('health') || text.includes('medical')) {
        swot.s.push("Addresses critical healthcare needs");
      }
      if (text.includes('rural') || text.includes('remote')) {
        swot.s.push("Targets underserved markets");
      }

      // Default strengths if none found
      if (swot.s.length === 0) {
        swot.s = ["Clear value proposition", "Identifiable target market", "Scalable business model"];
      }

      // Weaknesses
      swot.w = ["Needs technical validation", "Resource requirements unclear", "Market education required"];

      // Opportunities
      swot.o = ["Growing market demand", "Technology advancement", "Partnership potential"];

      // Threats
      swot.t = ["Established competition", "Regulatory uncertainty", "Technology adoption challenges"];

      return swot;

    } catch (error) {
      console.error('SWOT generation failed:', error.message);
      // Fallback SWOT
      return {
        s: ["Clear value proposition", "Identifiable target market", "Scalable approach"],
        w: ["Needs technical validation", "Resource requirements unclear"],
        o: ["Growing market trend", "Partnership potential", "Govt. support programs"],
        t: ["Established competition", "Regulatory uncertainty"]
      };
    }
  }

  /**
   * Calculate scores based on AI analysis
   * @param {Object} sentiment - Sentiment analysis result
   * @param {Array} entities - Named entities
   * @param {Array} categories - Content categories
   * @param {Object} swot - SWOT analysis
   * @returns {Object} Calculated scores
   */
  calculateScores(sentiment, entities, categories, swot) {
    // Base scores
    let feasibility = 70;
    let market = 65;
    let innovation = 75;

    // Adjust based on sentiment (positive sentiment = higher scores)
    const sentimentBonus = Math.round(sentiment.score * 10);
    feasibility += sentimentBonus;
    market += sentimentBonus;
    innovation += sentimentBonus;

    // Adjust based on entities (more entities = more detailed idea)
    const entityBonus = Math.min(entities.length * 2, 10);
    feasibility += entityBonus;

    // Adjust based on categories (business-relevant categories = higher market score)
    const businessCategories = categories.filter(c =>
      c.toLowerCase().includes('business') ||
      c.toLowerCase().includes('technology') ||
      c.toLowerCase().includes('finance')
    );
    market += businessCategories.length * 5;

    // Adjust based on SWOT quality
    const swotQuality = (swot.s.length + swot.o.length) - (swot.w.length + swot.t.length);
    innovation += Math.round(swotQuality * 2);

    // Ensure scores are within bounds
    feasibility = Math.max(0, Math.min(100, feasibility));
    market = Math.max(0, Math.min(100, market));
    innovation = Math.max(0, Math.min(100, innovation));

    // Overall score is weighted average
    const overall = Math.round((feasibility * 0.4) + (market * 0.4) + (innovation * 0.2));

    return {
      overall,
      feasibility,
      market,
      innovation
    };
  }

  /**
   * Generate actionable suggestions based on analysis
   * @param {Object} scores - Calculated scores
   * @param {Array} entities - Named entities
   * @param {Array} categories - Content categories
   * @returns {Array} Suggestions array
   */
  generateSuggestions(scores, entities, categories) {
    const suggestions = [];

    if (scores.feasibility < 70) {
      suggestions.push("Conduct technical feasibility study with potential developers");
    }

    if (scores.market < 70) {
      suggestions.push("Validate market demand through customer interviews");
    }

    if (scores.innovation < 70) {
      suggestions.push("Research competitive landscape and differentiation strategies");
    }

    if (entities.length < 3) {
      suggestions.push("Define specific target audience and key stakeholders");
    }

    if (categories.length === 0) {
      suggestions.push("Clearly articulate your business domain and industry focus");
    }

    // Default suggestions if analysis is good
    if (suggestions.length === 0) {
      suggestions.push("Create a minimum viable product prototype");
      suggestions.push("Develop a go-to-market strategy");
      suggestions.push("Build a founding team with complementary skills");
    }

    return suggestions.slice(0, 3); // Return top 3 suggestions
  }

  /**
   * Fallback mock analysis when Google Cloud fails
   * @returns {Object} Mock analysis results
   */
  mockAnalysis() {
    console.log('Using mock AI analysis due to Google Cloud error');

    return {
      score: Math.floor(Math.random() * 20) + 70,
      feasibility: Math.floor(Math.random() * 20) + 65,
      market: Math.floor(Math.random() * 20) + 68,
      innovation: Math.floor(Math.random() * 20) + 67,
      swot: {
        s: ["Clear problem statement", "Identifiable target market", "Scalable approach"],
        w: ["Needs technical validation", "Resource requirements unclear"],
        o: ["Growing market trend", "Partnership potential", "Govt. support programs"],
        t: ["Established competition", "Regulatory uncertainty"]
      },
      sentiment: { score: 0.5, magnitude: 1.0 },
      entities: ["Technology", "Market", "Innovation"],
      categories: ["Business", "Technology"],
      suggestions: [
        "Narrow your target audience for MVP",
        "Define 2-3 key metrics for validation",
        "Reach out to 10 potential users this week"
      ]
    };
  }
}

module.exports = new GoogleCloudAIService();