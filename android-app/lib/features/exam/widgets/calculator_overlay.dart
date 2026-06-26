import 'package:flutter/material.dart';
import 'dart:math' as math;

class CalculatorOverlay extends StatefulWidget {
  final VoidCallback onClose;

  const CalculatorOverlay({super.key, required this.onClose});

  @override
  State<CalculatorOverlay> createState() => _CalculatorOverlayState();
}

class _CalculatorOverlayState extends State<CalculatorOverlay> {
  Offset position = const Offset(50, 100);
  String display = '0';

  double? _evaluate(String expression) {
    String s = expression.replaceAll('×', '*').replaceAll('÷', '/').replaceAll(' ', '');
    
    // Auto-close unclosed parentheses
    int openBrackets = 0;
    int closeBrackets = 0;
    for (int i = 0; i < s.length; i++) {
      if (s[i] == '(') openBrackets++;
      if (s[i] == ')') closeBrackets++;
    }
    if (openBrackets > closeBrackets) {
      s += ')' * (openBrackets - closeBrackets);
    }

    try {
      final parser = ExpressionParser(s);
      return parser.evaluate();
    } catch (e) {
      return null;
    }
  }

  void _onPressed(String btnText) {
    setState(() {
      if (btnText == 'C') {
        display = '0';
      } else if (btnText == '=') {
        final result = _evaluate(display);
        if (result != null) {
          if (result == result.toInt()) {
            display = result.toInt().toString();
          } else {
            display = result.toStringAsFixed(4).replaceAll(RegExp(r'\.?0+$'), '');
          }
        } else {
          display = 'Error';
        }
      } else if (btnText == 'sin' || btnText == 'cos' || btnText == 'tan') {
        if (display == '0' || display == 'Error') {
          display = '$btnText(';
        } else {
          display += '$btnText(';
        }
      } else {
        if (display == '0' || display == 'Error') {
          if (btnText == '+' || btnText == '-' || btnText == '×' || btnText == '÷') {
            display = '0$btnText';
          } else {
            display = btnText;
          }
        } else {
          display += btnText;
        }
      }
    });
  }

  Widget _buildButton(String text, {Color? color}) {
    return Expanded(
      child: Padding(
        padding: const EdgeInsets.all(2.0),
        child: ElevatedButton(
          style: ElevatedButton.styleFrom(
            backgroundColor: color ?? Colors.grey.shade800,
            foregroundColor: Colors.white,
            padding: const EdgeInsets.all(12),
          ),
          onPressed: () => _onPressed(text),
          child: Text(text, style: const TextStyle(fontSize: 18)),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Positioned(
      left: position.dx,
      top: position.dy,
      child: GestureDetector(
        onPanUpdate: (details) {
          setState(() {
            position = Offset(position.dx + details.delta.dx, position.dy + details.delta.dy);
          });
        },
        child: Material(
          elevation: 8,
          borderRadius: BorderRadius.circular(12),
          child: Container(
            width: 250,
            decoration: BoxDecoration(
              color: Colors.grey.shade900,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: Colors.grey.shade700),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                // Header (Draggable Handle)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: Colors.blue.shade800,
                    borderRadius: const BorderRadius.vertical(top: Radius.circular(12)),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Icon(Icons.drag_indicator, color: Colors.white, size: 16),
                      const Text('Kalkulator', style: TextStyle(color: Colors.white, fontSize: 12)),
                      InkWell(
                        onTap: widget.onClose,
                        child: const Icon(Icons.close, color: Colors.white, size: 16),
                      ),
                    ],
                  ),
                ),
                // Display
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(12),
                  alignment: Alignment.centerRight,
                  child: Text(
                    display,
                    style: const TextStyle(color: Colors.white, fontSize: 24, fontWeight: FontWeight.bold),
                  ),
                ),
                const Divider(height: 1, color: Colors.grey),
                // Buttons
                Padding(
                  padding: const EdgeInsets.all(4.0),
                  child: Column(
                    children: [
                      Row(children: [_buildButton('sin'), _buildButton('cos'), _buildButton('tan'), _buildButton('C', color: Colors.red.shade700)]),
                      Row(children: [_buildButton('7'), _buildButton('8'), _buildButton('9'), _buildButton('÷', color: Colors.orange.shade700)]),
                      Row(children: [_buildButton('4'), _buildButton('5'), _buildButton('6'), _buildButton('×', color: Colors.orange.shade700)]),
                      Row(children: [_buildButton('1'), _buildButton('2'), _buildButton('3'), _buildButton('-', color: Colors.orange.shade700)]),
                      Row(children: [_buildButton('0'), _buildButton('.'), _buildButton('='), _buildButton('+', color: Colors.orange.shade700)]),
                    ],
                  ),
                )
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class ExpressionParser {
  final String s;
  int index = 0;

  ExpressionParser(this.s);

  double evaluate() {
    double result = parseExpression();
    if (index < s.length) {
      throw Exception("Extra characters at end");
    }
    return result;
  }

  double parseExpression() {
    double val = parseTerm();
    while (index < s.length) {
      if (s[index] == '+') {
        index++;
        val += parseTerm();
      } else if (s[index] == '-') {
        index++;
        val -= parseTerm();
      } else {
        break;
      }
    }
    return val;
  }

  double parseTerm() {
    double val = parseFactor();
    while (index < s.length) {
      if (s[index] == '*') {
        index++;
        val *= parseFactor();
      } else if (s[index] == '/') {
        index++;
        double denominator = parseFactor();
        if (denominator == 0) throw Exception("Division by zero");
        val /= denominator;
      } else {
        break;
      }
    }
    return val;
  }

  double parseFactor() {
    if (index >= s.length) return 0;

    if (s[index] == '-') {
      index++;
      return -parseFactor();
    }

    if (s[index] == '(') {
      index++; // consume '('
      double val = parseExpression();
      if (index < s.length && s[index] == ')') {
        index++; // consume ')'
      }
      return val;
    }

    if (index + 4 <= s.length && 
        (s.substring(index, index + 4) == 'sin(' || 
         s.substring(index, index + 4) == 'cos(' || 
         s.substring(index, index + 4) == 'tan(')) {
      String func = s.substring(index, index + 3);
      index += 4; // consume 'sin(' or 'cos(' or 'tan('
      double val = parseExpression();
      if (index < s.length && s[index] == ')') {
        index++; // consume ')'
      }
      double radians = val * math.pi / 180.0;
      if (func == 'sin') return math.sin(radians);
      if (func == 'cos') return math.cos(radians);
      if (func == 'tan') {
        if ((val - 90).abs() % 180 < 0.0001) throw Exception("Undefined");
        return math.tan(radians);
      }
    }

    int start = index;
    while (index < s.length && (RegExp(r'[0-9.]').hasMatch(s[index]))) {
      index++;
    }
    if (start == index) {
      throw Exception("Syntax error");
    }
    return double.parse(s.substring(start, index));
  }
}
