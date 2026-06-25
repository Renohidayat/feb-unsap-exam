import 'package:riverpod_annotation/riverpod_annotation.dart';

part 'exam_provider.g.dart';

class Question {
  final String id;
  final String text;
  // Untuk pilihan ganda, ini bisa berisi list. Untuk esai, kosong.
  final List<String>? options;
  final bool isEssay;
  final int maxScore;
  final String? imageUrl;

  Question({
    required this.id,
    required this.text,
    this.options,
    this.isEssay = true,
    this.maxScore = 0,
    this.imageUrl,
  });
}

class ExamState {
  final List<Question> questions;
  final int currentIndex;
  final Map<String, String> answers;
  final Set<String> bookmarked;

  ExamState({
    required this.questions,
    this.currentIndex = 0,
    this.answers = const {},
    this.bookmarked = const {},
  });

  ExamState copyWith({
    List<Question>? questions,
    int? currentIndex,
    Map<String, String>? answers,
    Set<String>? bookmarked,
  }) {
    return ExamState(
      questions: questions ?? this.questions,
      currentIndex: currentIndex ?? this.currentIndex,
      answers: answers ?? this.answers,
      bookmarked: bookmarked ?? this.bookmarked,
    );
  }
}

@riverpod
class ExamNotifier extends _$ExamNotifier {
  @override
  ExamState build() {
    // Inisialisasi awal (kosong). Nantinya akan di-load dari Firestore saat ujian mulai.
    return ExamState(questions: []);
  }

  void loadQuestions(List<Question> questions) {
    state = state.copyWith(questions: questions, currentIndex: 0);
  }

  void nextQuestion() {
    if (state.currentIndex < state.questions.length - 1) {
      state = state.copyWith(currentIndex: state.currentIndex + 1);
    }
  }

  void previousQuestion() {
    if (state.currentIndex > 0) {
      state = state.copyWith(currentIndex: state.currentIndex - 1);
    }
  }

  void jumpToQuestion(int index) {
    if (index >= 0 && index < state.questions.length) {
      state = state.copyWith(currentIndex: index);
    }
  }

  void setAnswer(String questionId, String answer) {
    final newAnswers = Map<String, String>.from(state.answers);
    newAnswers[questionId] = answer;
    state = state.copyWith(answers: newAnswers);
  }

  void toggleBookmark(String questionId) {
    final newBookmarked = Set<String>.from(state.bookmarked);
    if (newBookmarked.contains(questionId)) {
      newBookmarked.remove(questionId);
    } else {
      newBookmarked.add(questionId);
    }
    state = state.copyWith(bookmarked: newBookmarked);
  }
}
