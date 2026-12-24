import { UP, NAME, titleCase, normStr, escapeHtml, paras, isLongQuote, lastSurname } from "./textUtils.js";
import { INVIS, AI_TAGS, UTM, HYPH_BREAK, scanScrubIssues, scrubText } from "./scrubber.js";
import {
  ABNT10520_RULES_VERSION, SIGLAS, isSigla, mkCit, LATIN_ITALIC, REF_HEAD, startsRef, splitReferences, checkEtAlUniformity, checkCitationPeriods,
} from "./abnt10520.js";
import {
  STYLOMETRY_RULES_VERSION, HUMANIZER_SOURCE, HUMANIZER_PATTERNS, ABBR, splitSentences, wordsOf, countWords, sentenceStats, CV_BANDS, cvBand, CLICHES_DEFAULT, compileCliche, findCliches, highlightHtml, analyzeStyle,
} from "./stylometry.js";
import {
  collectCitations, parseEntry, crossCheckRefs, extractDois, refBlockFor, compareRef,
} from "./citationAuditor.js";
import {
  buildProposals, createReviewSession, acceptProposal, rejectProposal, acceptAllProposals, undoLastAction, resetSession, renderSessionText, summarizeSession,
} from "./diffEngine.js";
import {
  ABNT6023_RULES_VERSION, classifyReferenceType, referenceSortKey, auditReferenceEntry, sortReferencesAlphabetically, auditReferencesSection, formatReferencesSectionSorted, isCaptionOrNote,
} from "./abnt6023.js";
import {
  detectAiSyntaxPatterns, detectHumanizerPatterns, buildVoiceProfile, compareToVoiceProfile, extractProtectedTokens, validateConceptualPreservation, buildLiteraryReviewPrompt,
} from "./literaryReview.js";
import {
  sha256Hex, blockHash, preservationLoss, normalizeBlock, parseSource, proposeForBlocks, buildReview, SOURCE_SCHEMA, REVIEW_SCHEMA,
} from "./mathlabBridge.js";
import {
  AI_SUGGESTION_SCHEMA, buildAiPrompt, parseAiResponse, validateAiResponse, aiSuggestionsToProposals, createAiReviewSession, aiSessionToBlockProposal,
} from "./aiBridge.js";
import {
  locateCrossCheck, locateMissingCitations, locateUncitedReferences,
} from "./citationLocations.js";
import {
  NETWORK_HOSTS, classifyUrl, describeOutgoing, offlineError, createNetworkLog,
} from "./networkLog.js";
import {
  createAuditWorkerClient, AUDIT_WORKER_PROTOCOL,
} from "./auditWorkerClient.js";
import {
  SPELL_FORMAT, hash2, packBloom, readBloom, createSpellChecker, findMisspellings,
} from "./spell.js";
import {
  PTBR_RULES_VERSION, PT_REGISTROS, PT_REGRAS, PT_SEVERIDADES, trechosProtegidos, analisarPortugues, propostasPortugues, resumoPortugues,
} from "./ptRevisor.js";
import { SERVICE_CATALOG, buildServicePlan, applyServicePlan, serviceReportMarkdown, outputBaseName } from "./serviceFlow.js";
import {
  PT_SUGGESTION_SCHEMA, PT_CATEGORIES, buildPtPrompt, validatePtResponse, parsePtResponse, ptSuggestionsToProposals, createPtReviewSession,
} from "./ptAiBridge.js";

export {
  UP, NAME, titleCase, normStr, escapeHtml, paras, isLongQuote, lastSurname,
  INVIS, AI_TAGS, UTM, HYPH_BREAK, scanScrubIssues, scrubText,
  SIGLAS, isSigla, mkCit, LATIN_ITALIC, REF_HEAD, startsRef, splitReferences, checkEtAlUniformity, checkCitationPeriods,
  ABBR, splitSentences, wordsOf, countWords, sentenceStats, CV_BANDS, cvBand, CLICHES_DEFAULT, compileCliche, findCliches, highlightHtml, analyzeStyle,
  collectCitations, parseEntry, crossCheckRefs, extractDois, refBlockFor, compareRef,
  buildProposals, createReviewSession, acceptProposal, rejectProposal, acceptAllProposals, undoLastAction, resetSession, renderSessionText, summarizeSession,
  classifyReferenceType, referenceSortKey, auditReferenceEntry, sortReferencesAlphabetically, auditReferencesSection, formatReferencesSectionSorted, isCaptionOrNote,
  detectAiSyntaxPatterns, detectHumanizerPatterns, buildVoiceProfile, compareToVoiceProfile, extractProtectedTokens, validateConceptualPreservation, buildLiteraryReviewPrompt,
  sha256Hex, blockHash, preservationLoss, normalizeBlock, parseSource, proposeForBlocks, buildReview, SOURCE_SCHEMA, REVIEW_SCHEMA,
  AI_SUGGESTION_SCHEMA, buildAiPrompt, parseAiResponse, validateAiResponse, aiSuggestionsToProposals, createAiReviewSession, aiSessionToBlockProposal,
  locateCrossCheck, locateMissingCitations, locateUncitedReferences,
  NETWORK_HOSTS, classifyUrl, describeOutgoing, offlineError, createNetworkLog,
  SPELL_FORMAT, hash2, packBloom, readBloom, createSpellChecker, findMisspellings,
  PTBR_RULES_VERSION, PT_REGISTROS, PT_REGRAS, PT_SEVERIDADES, trechosProtegidos, analisarPortugues, propostasPortugues, resumoPortugues,
  PT_SUGGESTION_SCHEMA, PT_CATEGORIES, buildPtPrompt, validatePtResponse, parsePtResponse, ptSuggestionsToProposals, createPtReviewSession,
  SERVICE_CATALOG, buildServicePlan, applyServicePlan, serviceReportMarkdown, outputBaseName,
  createAuditWorkerClient, AUDIT_WORKER_PROTOCOL,
  ABNT10520_RULES_VERSION, ABNT6023_RULES_VERSION, STYLOMETRY_RULES_VERSION, HUMANIZER_SOURCE, HUMANIZER_PATTERNS,
};

export const ScriptaCore = {
  INVIS, AI_TAGS, UTM, HYPH_BREAK, scanScrubIssues, scrubText,
  mkCit, titleCase, normStr, escapeHtml, paras, isLongQuote,
  SIGLAS, isSigla, LATIN_ITALIC, checkEtAlUniformity, checkCitationPeriods,
  splitSentences, countWords, sentenceStats, cvBand, CV_BANDS,
  CLICHES_DEFAULT, findCliches, highlightHtml, analyzeStyle,
  collectCitations, splitReferences, crossCheckRefs, extractDois, refBlockFor, compareRef,
  buildProposals, createReviewSession, acceptProposal, rejectProposal, acceptAllProposals, undoLastAction, resetSession, renderSessionText, summarizeSession,
  classifyReferenceType, referenceSortKey, auditReferenceEntry, sortReferencesAlphabetically, auditReferencesSection, formatReferencesSectionSorted, isCaptionOrNote,
  detectAiSyntaxPatterns, detectHumanizerPatterns, buildVoiceProfile, compareToVoiceProfile, extractProtectedTokens, validateConceptualPreservation, buildLiteraryReviewPrompt,
  sha256Hex, blockHash, preservationLoss, normalizeBlock, parseSource, proposeForBlocks, buildReview, SOURCE_SCHEMA, REVIEW_SCHEMA,
  AI_SUGGESTION_SCHEMA, buildAiPrompt, parseAiResponse, validateAiResponse, aiSuggestionsToProposals, createAiReviewSession, aiSessionToBlockProposal,
  locateCrossCheck, locateMissingCitations, locateUncitedReferences,
  NETWORK_HOSTS, classifyUrl, describeOutgoing, offlineError, createNetworkLog,
  SPELL_FORMAT, hash2, packBloom, readBloom, createSpellChecker, findMisspellings,
  PTBR_RULES_VERSION, PT_REGISTROS, PT_REGRAS, PT_SEVERIDADES, trechosProtegidos, analisarPortugues, propostasPortugues, resumoPortugues,
  PT_SUGGESTION_SCHEMA, PT_CATEGORIES, buildPtPrompt, validatePtResponse, parsePtResponse, ptSuggestionsToProposals, createPtReviewSession,
  SERVICE_CATALOG, buildServicePlan, applyServicePlan, serviceReportMarkdown, outputBaseName,
  createAuditWorkerClient, AUDIT_WORKER_PROTOCOL,
  ABNT10520_RULES_VERSION, ABNT6023_RULES_VERSION, STYLOMETRY_RULES_VERSION, HUMANIZER_SOURCE, HUMANIZER_PATTERNS,
};

export default ScriptaCore;
