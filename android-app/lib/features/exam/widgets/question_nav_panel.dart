import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:feb_unsap_exam/features/exam/providers/exam_provider.dart';

class QuestionNavPanel extends ConsumerWidget {
  const QuestionNavPanel({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final examState = ref.watch(examNotifierProvider);
    final questions = examState.questions;

    return Container(
      padding: const EdgeInsets.all(16),
      height: MediaQuery.of(context).size.height * 0.5, // Setengah layar
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Navigasi Soal',
                style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
              ),
              IconButton(
                icon: const Icon(Icons.close),
                onPressed: () => Navigator.pop(context),
              )
            ],
          ),
          const Divider(),
          // Legend
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceEvenly,
            children: [
              _buildLegend(Colors.green, 'Terjawab'),
              _buildLegend(Colors.orange, 'Ditandai'),
              _buildLegend(Colors.grey.shade300, 'Belum'),
            ],
          ),
          const SizedBox(height: 16),
          Expanded(
            child: GridView.builder(
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 5,
                crossAxisSpacing: 10,
                mainAxisSpacing: 10,
              ),
              itemCount: questions.length,
              itemBuilder: (context, index) {
                final q = questions[index];
                final isAnswered = examState.answers.containsKey(q.id) && examState.answers[q.id]!.isNotEmpty;
                final isBookmarked = examState.bookmarked.contains(q.id);
                final isCurrent = examState.currentIndex == index;

                Color bgColor = Colors.grey.shade300;
                Color textColor = Colors.black;

                if (isBookmarked) {
                  bgColor = Colors.orange;
                  textColor = Colors.white;
                } else if (isAnswered) {
                  bgColor = Colors.green;
                  textColor = Colors.white;
                }

                return InkWell(
                  onTap: () {
                    FocusScope.of(context).unfocus();
                    ref.read(examNotifierProvider.notifier).jumpToQuestion(index);
                    Navigator.pop(context);
                  },
                  child: Container(
                    decoration: BoxDecoration(
                      color: bgColor,
                      borderRadius: BorderRadius.circular(8),
                      border: isCurrent ? Border.all(color: Colors.blue.shade900, width: 3) : null,
                    ),
                    alignment: Alignment.center,
                    child: Text(
                      '${index + 1}',
                      style: TextStyle(
                        color: textColor,
                        fontWeight: FontWeight.bold,
                        fontSize: 18,
                      ),
                    ),
                  ),
                );
              },
            ),
          )
        ],
      ),
    );
  }

  Widget _buildLegend(Color color, String label) {
    return Row(
      children: [
        Container(width: 16, height: 16, color: color),
        const SizedBox(width: 4),
        Text(label, style: const TextStyle(fontSize: 12)),
      ],
    );
  }
}
